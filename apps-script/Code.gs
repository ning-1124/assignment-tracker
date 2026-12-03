// DueDue AI backend — Google Apps Script web app.
//
// Setup (copy this file into script.google.com):
//   1. Deploy > New deployment > Web app. Execute as: Me. Access: Anyone.
//   2. Copy the /exec URL into AI_URL at the top of app.js.
//   3. Project Settings > Script properties > add ILMU_API_KEY with your key.
//      NEVER paste the key itself into this file.
//   4. Enable the Drive API: in the editor, "Services +" (left sidebar) >
//      Google Drive API > Identifier "Drive" > Add. Also enable
//      "Advanced Google services" runs automatically once added.
//      REQUIRED for converting Word/Excel/PowerPoint/other uploads.
//   5. The script needs Drive create/delete scope: after adding the service,
//      Deploy > New deployment again so the new scopes are requested.

var ILMU_API_URL = "https://api.ilmu.ai/anthropic/v1/messages";
var ILMU_MODEL = "ilmu-glm-5.3";
var MAX_TEXT_CHARS = 60000; // same cap as the frontend applies

// Quick browser test: open the /exec URL and you should see this text.
function doGet() {
  return ContentService.createTextOutput("DueDue AI is running");
}

function doPost(e) {
  try {
    var payload = JSON.parse(e.postData.contents);
    var today = (payload.today || "").toString();

    var apiKey = PropertiesService.getScriptProperties().getProperty("ILMU_API_KEY");
    if (!apiKey) {
      return jsonOut({ error: "Missing ILMU_API_KEY script property." });
    }

    var body;

    if (payload.mode === "semester") {
      // Academic calendar upload: return only the semester dates JSON
      return askIlmuSemester(payload, today, apiKey);
    } else if (payload.image) {
      // One image upload (routed here when the browser sends a resized JPEG)
      body = buildImageBody([payload.image], today, payload.semester);
    } else if (payload.images && payload.images.length > 0) {
      // Scanned PDF: first 5 pages rendered to JPEGs by the browser
      var imgs = payload.images.slice(0, 5);
      body = buildImageBody(imgs, today, payload.semester);
    } else if (payload.mode === "convert") {
      var converted = convertFileToText(payload);
      if (converted.error) return jsonOut({ error: converted.error });
      body = buildTextBody(converted.text, today, payload.semester);
    } else {
      // Plain pasted text / browser-extracted text (PDF, docx, pptx)
      var text = (payload.text || "").toString();
      if (!text) {
        return jsonOut({ error: "No text provided." });
      }
      body = buildTextBody(text, today, payload.semester);
    }

    return askIlmu(body, apiKey);
  } catch (err) {
    return jsonOut({ error: String(err && err.message ? err.message : err) });
  }
}

// ---------- request builders ----------

// Week rules text built from the semester settings sent with the request.
// Falls back to a generic "no week calendar known" rule so the model still
// behaves sensibly when the app has no semester saved.
function semesterRule(semester) {
  if (
    semester &&
    semester.week1_start &&
    /^\d{4}-\d{2}-\d{2}$/.test(semester.week1_start) &&
    (semester.break_start || "") === ""
  ) {
    return (
      "For 'Week N' references: Week 1 starts Monday " + semester.week1_start +
      ", with no mid-semester break (every week is counted). "
    );
  }
  if (
    semester &&
    semester.week1_start &&
    /^\d{4}-\d{2}-\d{2}$/.test(semester.week1_start) &&
    semester.break_start &&
    /^\d{4}-\d{2}-\d{2}$/.test(semester.break_start)
  ) {
    var weeks = parseInt(semester.break_weeks, 10);
    if (isNaN(weeks) || weeks < 0) weeks = 1;
    var breakStart = new Date(semester.break_start + "T00:00:00");
    var breakEnd = new Date(breakStart.getTime() + weeks * 7 * 24 * 60 * 60 * 1000);
    var breakEndStr = Utilities.formatDate(breakEnd, "UTC", "yyyy-MM-dd");
    return (
      "For 'Week N' references: Week 1 starts Monday " + semester.week1_start +
      ", and the mid-semester break " + semester.break_start + " to " + breakEndStr +
      " is NOT counted as a week. "
    );
  }
  return (
    "For 'Week N' references: no teaching calendar is known. " +
    "If the text gives week numbers without dates, reply []. "
  );
}

function buildTextBody(text, today, semester) {
  if (text.length > MAX_TEXT_CHARS) text = text.slice(0, MAX_TEXT_CHARS);
  return {
    model: ILMU_MODEL,
    max_tokens: 4000,
    system: systemPrompt(semester),
    messages: [
      {
        role: "user",
        content: "Today's date is " + today + ".\n\nText:\n" + text
      }
    ]
  };
}

function buildImageBody(base64Images, today, semester) {
  var content = [];
  for (var i = 0; i < base64Images.length; i++) {
    content.push({
      type: "image",
      source: {
        type: "base64",
        media_type: "image/jpeg",
        data: base64Images[i]
      }
    });
  }
  content.push({
    type: "text",
    text: "Today's date is " + today + ".\n\nFind all deadlines in these images."
  });
  return {
    model: ILMU_MODEL,
    max_tokens: 4000,
    system: systemPrompt(semester),
    messages: [{ role: "user", content: content }]
  };
}

// ---------- text conversion for "convert" mode ----------
// Upload to Drive with a known Google type so it converts, read the text out
// of the resulting Google file, then delete the temp file immediately.

// Plain mime type strings (DriveApp.MimeType.* is not available here):
// uploading with a Google target type makes Drive convert the file.
var GOOGLE_DOC = "application/vnd.google-apps.document";
var GOOGLE_SLIDES = "application/vnd.google-apps.presentation";
var GOOGLE_SHEETS = "application/vnd.google-apps.spreadsheet";

var CONVERT_TYPES = {
  // Word/RTF/ODT/text -> Google Docs
  doc: GOOGLE_DOC,
  docx: GOOGLE_DOC,
  rtf: GOOGLE_DOC,
  odt: GOOGLE_DOC,
  txt: GOOGLE_DOC,
  // PowerPoint -> Google Slides
  ppt: GOOGLE_SLIDES,
  pptx: GOOGLE_SLIDES,
  // Excel -> Google Sheets
  xls: GOOGLE_SHEETS,
  xlsx: GOOGLE_SHEETS,
  csv: GOOGLE_SHEETS
};

function convertFileToText(payload) {
  try {
    var fileName = (payload.fileName || "upload").toString();
    var ext = fileName.match(/\.([^.]+)$/);
    ext = ext ? ext[1].toLowerCase() : "";
    var target = CONVERT_TYPES[ext];
    if (!target) {
      return { error: "Can't convert ." + (ext || "?") + " files yet. Try PDF, .docx, .pptx, or take a screenshot." };
    }

    var bytes = Utilities.base64Decode(payload.file);
    var mime = (payload.mimeType || "application/octet-stream").toString();
    var blob = Utilities.newBlob(bytes, mime, fileName);

    // Drive API (advanced service) converts when the upload mimeType is a
    // Google Docs/Slides/Sheets type.
    var upload = Drive.Files.insert(
      { title: "duedue_temp_" + Date.now(), mimeType: target },
      blob
    );
    var fileId = upload.id;

    var text;
    try {
      text = readGoogleFileText(fileId, target);
    } finally {
      // Delete the temporary file right away, even if reading failed
      try {
        Drive.Files.remove(fileId);
      } catch (ignored) {}
    }

    if (!text || !text.replace(/\s+/g, "")) {
      return { error: "The file was read but contained no text. Is it empty or an image-only document? Try a screenshot instead." };
    }
    return { text: text };
  } catch (err) {
    return { error: "Couldn't convert the file: " + String(err && err.message ? err.message : err) };
  }
}

function readGoogleFileText(fileId, target) {
  if (target === GOOGLE_SHEETS) {
    var ss = SpreadsheetApp.openById(fileId);
    var out = [];
    var sheets = ss.getSheets();
    for (var i = 0; i < sheets.length; i++) {
      var values = sheets[i].getDataRange().getValues();
      if (values.length === 0) continue;
      var lines = [];
      for (var r = 0; r < values.length; r++) {
        lines.push(values[r].join(" "));
      }
      out.push("Sheet: " + sheets[i].getName() + "\n" + lines.join("\n"));
    }
    return out.join("\n\n");
  }
  if (target === GOOGLE_SLIDES) {
    var deck = SlidesApp.openById(fileId);
    var slides = deck.getSlides();
    var slideTexts = [];
    for (var s = 0; s < slides.length; s++) {
      var texts = [];
      var pageElements = slides[s].getPageElements();
      for (var p = 0; p < pageElements.length; p++) {
        var el = pageElements[p];
        if (el.getPageElementType() === SlidesApp.PageElementType.SHAPE) {
          var t = el.asShape().getText().asString();
          if (t) texts.push(t.trim());
        } else if (el.getPageElementType() === SlidesApp.PageElementType.TABLE) {
          var table = el.asTable();
          for (var row = 0; row < table.getNumRows(); row++) {
            var cells = [];
            for (var col = 0; col < table.getNumColumns(); col++) {
              cells.push(table.getCell(row, col).getText().asString().trim());
            }
            texts.push(cells.join(" "));
          }
        }
      }
      if (texts.length > 0) slideTexts.push("Slide " + (s + 1) + ": " + texts.join(" "));
    }
    return slideTexts.join("\n\n");
  }
  // Default: Google Docs
  var doc = DocumentApp.openById(fileId);
  return doc.getBody().getText();
}

// ---------- shared: system prompt + API call ----------

function systemPrompt(semester) {
  return (
    "You find assignment deadlines in messages from lecturers. " +
    "Find every assignment, test, quiz, presentation or event deadline in the text. " +
    "Only include real deadlines (submissions, tests, quizzes, presentations, events with a date). " +
    "Ignore public holidays and general dates. " +
    "Today's date is given to you; convert relative dates like 'next Friday' or 'tomorrow' " +
    "to real dates in YYYY-MM-DD format. " +
    semesterRule(semester) +
    "Estimate Week N dates as the Monday of that week unless the text gives a specific day. " +
    "Reply ONLY with a JSON array, no other text, in this exact shape: " +
    '[{"subject":"","title":"","type":"assignment|test|quiz|presentation|event","due_date":"YYYY-MM-DD","due_time":"HH:MM or null","notes":""}] ' +
    "Use the subject code when the text has one. " +
    "title: max 6 words. " +
    "notes: max 15 words, only the most useful info (weight %, format, where to submit). " +
    "If nothing is found, reply []."
  );
}

// ---------- "semester" mode: read an academic calendar ----------
// Finds the Week 1 start date and mid-semester break in an uploaded academic
// calendar (PDF text, page images or a photo) and returns only:
// {"week1_start":"YYYY-MM-DD","break_start":"YYYY-MM-DD","break_weeks":1}

function semesterPrompt() {
  return (
    "You read university academic calendars. " +
    "Find the start of the semester and the mid-semester break. " +
    "Week 1 start: the Monday when teaching begins (Week 1 / Minggu 1), as YYYY-MM-DD. " +
    "Break start: the Monday the mid-semester break begins (cuti pertengahan semester), " +
    "as YYYY-MM-DD, or an empty string if there is no break. " +
    "Break weeks: how many weeks the break lasts (usually 1). " +
    "Ignore finals week, registration and holidays that are not the mid-semester break. " +
    "Reply ONLY with a JSON object, no other text, in this exact shape: " +
    '{"week1_start":"YYYY-MM-DD","break_start":"YYYY-MM-DD","break_weeks":1}'
  );
}

function askIlmuSemester(payload, today, apiKey) {
  var content = [];
  var text = (payload.text || "").toString();

  if (payload.image) {
    content.push({
      type: "image",
      source: { type: "base64", media_type: "image/jpeg", data: payload.image }
    });
  } else if (payload.images && payload.images.length > 0) {
    for (var i = 0; i < payload.images.length && i < 5; i++) {
      content.push({
        type: "image",
        source: { type: "base64", media_type: "image/jpeg", data: payload.images[i] }
      });
    }
  } else if (text) {
    if (text.length > MAX_TEXT_CHARS) text = text.slice(0, MAX_TEXT_CHARS);
    content.push({ type: "text", text: "Academic calendar text:\n" + text });
  } else {
    return jsonOut({ error: "No calendar text or image provided." });
  }

  content.push({
    type: "text",
    text: "Today's date is " + today + ".\n\nFind the semester dates in this academic calendar."
  });

  var request = {
    model: ILMU_MODEL,
    max_tokens: 1000,
    system: semesterPrompt(),
    messages: [{ role: "user", content: content }]
  };

  var response = UrlFetchApp.fetch(ILMU_API_URL, {
    method: "post",
    contentType: "application/json",
    headers: {
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01"
    },
    payload: JSON.stringify(request),
    muteHttpExceptions: true
  });

  if (response.getResponseCode() !== 200) {
    return jsonOut({ error: "ILMU API error (HTTP " + response.getResponseCode() + ")." });
  }

  var reply = JSON.parse(response.getContentText());
  var resultText = "";
  if (reply.content && reply.content.length > 0) {
    for (var c = 0; c < reply.content.length; c++) {
      if (reply.content[c].type === "text") resultText += reply.content[c].text || "";
    }
  }

  // Strip ``` fences the model sometimes adds around the JSON
  var cleaned = resultText.trim();
  if (cleaned.indexOf("```") !== -1) {
    cleaned = cleaned.replace(/```[a-zA-Z]*\s*/g, "").replace(/```/g, "").trim();
  }

  var result;
  try {
    result = JSON.parse(cleaned);
  } catch (err) {
    return jsonOut({ error: "Couldn't find the semester dates in that calendar." });
  }

  var week1 = (result.week1_start || "").toString();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(week1)) {
    return jsonOut({ error: "Couldn't find the semester dates in that calendar." });
  }

  var breakStart = (result.break_start || "").toString();
  var breakWeeks = parseInt(result.break_weeks, 10);
  if (isNaN(breakWeeks) || breakWeeks < 0) breakWeeks = 1;

  return jsonOut({
    week1_start: week1,
    break_start: breakStart,
    break_weeks: breakWeeks
  });
}

function askIlmu(body, apiKey) {
  var response = UrlFetchApp.fetch(ILMU_API_URL, {
    method: "post",
    contentType: "application/json",
    headers: {
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01"
    },
    payload: JSON.stringify(body),
    muteHttpExceptions: true
  });


  var status = response.getResponseCode();
  if (status !== 200) {
    return jsonOut({ error: "ILMU API error (HTTP " + status + ")." });
  }

  var reply = JSON.parse(response.getContentText());
  var content = "";
  if (reply.content && reply.content.length > 0) {
    for (var i = 0; i < reply.content.length; i++) {
      if (reply.content[i].type === "text") {
        content += reply.content[i].text || "";
      }
    }
  }

  // Strip ``` fences the model sometimes adds around the JSON
  var cleaned = content.trim();
  if (cleaned.indexOf("```") !== -1) {
    cleaned = cleaned.replace(/```[a-zA-Z]*\s*/g, "").replace(/```/g, "").trim();
  }

  var deadlines = JSON.parse(cleaned);
  if (!Array.isArray(deadlines)) {
    return jsonOut({ error: "Unexpected AI reply format." });
  }

  return jsonOut(deadlines);
}

function jsonOut(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(
    ContentService.MimeType.JSON
  );
}
