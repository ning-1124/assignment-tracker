// DueDue AI backend — Google Apps Script web app.
//
// CHANGED in v31: "mode": "plan" now accepts "member_names" (real names, used
// in the task split instead of "Member 1, Member 2…"), and for groups bigger
// than 8 members the AI may split them into small teams (e.g. Team A:
// research, Team B: writing) while still listing every member.
// AFTER EDITING THIS FILE you must copy it into
// script.google.com and Deploy > Manage deployments > Edit (pencil) >
// Version: New version > Deploy, so the web app serves the new code.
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
    } else if (payload.mode === "plan") {
      // "Help me start": outline + dated steps + group task split
      return askIlmuPlan(payload, today, apiKey);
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
      return askIlmu(body, apiKey, converted.text);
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
    "CHAT ORDER RULE: when the text is a chat or message thread, later messages override earlier ones. " +
    "If a deadline is moved, extended or rescheduled (e.g. 'I'll consider submissions in week 10'), " +
    "use the NEW date as due_date and put the old date at the start of notes, " +
    "like 'Originally 30 Nov. ...' Only output the deadline once, with the final (latest) date. " +
    semesterRule(semester) +
    "Estimate Week N dates as the Monday of that week unless the text gives a specific day. " +
    "ALSO write a short summary of what the file or message asks for: 3 to 5 bullet points, " +
    "max 60 words total, in the SAME LANGUAGE as the source text (Malay text -> Malay bullets). " +
    "Each bullet is one short sentence about what is required, where or when to submit, or other key instructions. " +
    "Reply ONLY with a JSON object, no other text, in this exact shape: " +
    '{"summary":["","",""],"deadlines":[{"subject":"","title":"","type":"assignment|test|quiz|presentation|event","due_date":"YYYY-MM-DD","due_time":"HH:MM or null","notes":""}]} ' +
    "Use the subject code when the text has one. " +
    "title: max 6 words. " +
    "notes: max 15 words, only the most useful info (weight %, format, where to submit). " +
    'If no deadlines are found, use an empty array for "deadlines". ' +
    "If the text is empty or has no instructions at all, use an empty array for summary too."
  );
}

// ---------- "semester" mode: read an academic calendar ----------
// Finds EVERY semester in an uploaded academic calendar (PDF text, page
// images or a photo) and returns them all as an array:
// [{"name":"","week1_start":"YYYY-MM-DD","break_start":"YYYY-MM-DD or null","break_weeks":1,"teaching_weeks":14}]
// The app shows "Which semester are you in?" and the user taps theirs.

function semesterPrompt(today) {
  return (
    "You read university academic calendars (takwim akademik). " +
    "Find EVERY semester in the calendar (semester 1, semester 2, etc. — each session/year). " +
    "TODAY'S DATE IS " + today + ". " +
    "YEAR RULE (very important): copy the EXACT year written in the document. " +
    "If a date is written as day/month without a year, use the year written next to it " +
    "in the document. NEVER guess a year, NEVER use today's year, NEVER change the year " +
    "to be closer to today. A calendar from 2025/2016 written with 2025 dates must stay 2025. " +
    "For each semester give: " +
    "name: short label like 'Semester 1 2026/27' exactly as the calendar names it. " +
    "week1_start: the Monday when teaching begins (Week 1 / Minggu 1), as YYYY-MM-DD. " +
    "break_start: the Monday the mid-semester break begins (cuti pertengahan semester), " +
    "as YYYY-MM-DD, or null if that semester has no break. " +
    "break_weeks: how many weeks the break lasts (usually 1). " +
    "teaching_weeks: how many teaching weeks that semester has (count them in the calendar; " +
    "use 14 if the calendar doesn't say). " +
    "Ignore finals week, registration and holidays that are not the mid-semester break. " +
    "Order the array as the calendar lists the semesters. " +
    "Reply ONLY with a JSON array, no other text, in this exact shape: " +
    '[{"name":"Semester 1 2026/27","week1_start":"YYYY-MM-DD","break_start":"YYYY-MM-DD or null","break_weeks":1,"teaching_weeks":14}]'
  );
}

// ---------- "plan" mode: Help me start ----------
// The app sends the assignment details + group size; the AI writes a
// practical outline, steps dated from today to 1 day before the due date,
// and a task split for groups. Reply shape:
// {"outline":["1. Pengenalan",...],
//  "steps":[{"title":"Find 3 sources","date":"YYYY-MM-DD"},...],
//  "split":[{"member":"Member 1","tasks":["Pengenalan","References"]},...]}

function planPrompt(payload, today) {
  var groupSize = parseInt(payload.group_size, 10);
  if (isNaN(groupSize) || groupSize < 1) groupSize = 1;
  var names = [];
  if (payload.member_names && payload.member_names.length > 0) {
    for (var i = 0; i < payload.member_names.length; i++) {
      var nm = String(payload.member_names[i] || "").trim();
      if (nm) names.push(nm);
    }
  }

  var groupLine;
  if (groupSize > 1) {
    if (names.length > 0) {
      groupLine =
        "This is a GROUP assignment with " + names.length + " members: " + names.join(", ") + ". " +
        "The 'split' array MUST have exactly " + names.length + " entries, one per member, " +
        "using the member's REAL NAME in the 'member' field. " +
        "Split the outline sections and tasks fairly between the members. " +
        "Give every member a mix of writing and research work. ";
    } else {
      groupLine =
        "This is a GROUP assignment with " + groupSize + " members (Member 1 to Member " + groupSize + "). " +
        "The 'split' array MUST have exactly " + groupSize + " entries, one per member. " +
        "Split the outline sections and tasks fairly between the members. " +
        "Give every member a mix of writing and research work. ";
    }
    if (groupSize > 8) {
      // Bigger groups: teams keep the split readable while every member stays listed
      groupLine +=
        "BIG GROUP RULE: this group has more than 8 members, so the AI MAY organize the split " +
        "as small teams instead of one entry per member (e.g. Team A: research, Team B: writing). " +
        "When using teams, put the team name and its members in 'member' like " +
        "'Team A (Alice, Bob, Chan): research' or list every member with their team in their entry. " +
        "Every member MUST still be listed exactly once somewhere in the 'split' array. ";
    }
  } else {
    groupLine = "This is an INDIVIDUAL assignment. Return an empty array for 'split'. ";
  }

  return (
    "You are a study planner for MALAYSIAN UNIVERSITY students (undergraduate, semester system). " +
    "You write a practical, realistic plan to START and FINISH a university assignment. " +
    "TODAY'S DATE IS " + today + ". The assignment is due " + payload.due_date + ". " +
    "Write the outline and ALL step titles in the SAME LANGUAGE as the assignment source text " +
    "(Malay source -> Malay outline and steps, e.g. 'Pengenalan', 'Cari 3 sumber'; English source -> English). " +
    "Use the standard Malaysian university report structure the assignment asks for " +
    "(typically: Pengenalan/Introduction, Isi Kandungan body sections, Kesimpulan/Conclusion, Rujukan/References). " +
    "The plan must be PRACTICAL: start with understanding the question and finding sources, " +
    "end with writing, proofreading and submission checks. Follow any format, word count, " +
    "weight or submission instructions found in the notes, summary or source text. " +
    groupLine +
    "STEPS RULE: the 'steps' array has 4 to 8 steps, each with a title (max 8 words) and a date. " +
    "Spread the steps evenly between today (" + today + ") and 1 day before the due date " +
    "(the last step MUST NOT be on or after the due date). " +
    "Order steps by date, earliest first. Dates are real dates in YYYY-MM-DD format. " +
    "Step titles describe one concrete action each, like 'Find 3 sources', 'Write first draft', 'Proofread and format'. " +
    "SPLIT RULE: each member's 'tasks' lists the outline sections and duties they own, using the " +
    "same wording as the outline. " +
    "Reply ONLY with a JSON object, no other text, in this exact shape: " +
    '{"outline":["1. Pengenalan","2. ..."],"steps":[{"title":"Find 3 sources","date":"YYYY-MM-DD"}],' +
    '"split":[{"member":"Member 1","tasks":["Pengenalan"]}]} ' +
    "outline: 4 to 8 numbered entries, the report's section headings in order. " +
    "If the source text or notes are empty, plan based on the title and type alone."
  );
}

function askIlmuPlan(payload, today, apiKey) {
  var parts = [];
  parts.push("Assignment to plan:");
  parts.push("Title: " + (payload.title || "").toString());
  parts.push("Subject: " + (payload.subject || "").toString());
  parts.push("Due date: " + (payload.due_date || "").toString());
  if (payload.notes) parts.push("Notes: " + payload.notes.toString());
  if (payload.summary) parts.push("Summary of the source: " + payload.summary.toString());
  var sourceText = (payload.source_text || "").toString();
  if (sourceText) parts.push("Source text (the original assignment instructions):\n" + sourceText.substring(0, MAX_TEXT_CHARS));

  var request = {
    model: ILMU_MODEL,
    max_tokens: 2000,
    system: planPrompt(payload, today),
    messages: [
      {
        role: "user",
        content: parts.join("\n\n") + "\n\nWrite the outline, the dated steps and the task split."
      }
    ]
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
    return jsonOut({ error: "The AI reply wasn't valid plan JSON. Try again." });
  }

  var out = {
    outline: Array.isArray(result.outline) ? result.outline : [],
    steps: Array.isArray(result.steps) ? result.steps : [],
    split: Array.isArray(result.split) ? result.split : []
  };

  if (out.steps.length === 0) {
    return jsonOut({ error: "The AI didn't return any steps. Try again." });
  }
  return jsonOut(out);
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
    text: "Today's date is " + today + ".\n\nFind every semester in this academic calendar."
  });

  var request = {
    model: ILMU_MODEL,
    max_tokens: 2000,
    system: semesterPrompt(today),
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

  // Accept a bare array, a {semesters:[...]} object, or a single legacy
  // {week1_start,...} object — all normalized to the semesters array.
  var semesters;
  if (Array.isArray(result)) {
    semesters = result;
  } else if (result && Array.isArray(result.semesters)) {
    semesters = result.semesters;
  } else if (result && result.week1_start) {
    semesters = [result];
  } else {
    return jsonOut({ error: "Couldn't find the semester dates in that calendar." });
  }

  // Keep only entries with a valid week1_start; normalize the rest of the fields
  var out = [];
  for (var s = 0; s < semesters.length && out.length < 10; s++) {
    var sem = semesters[s];
    if (!sem) continue;
    var week1 = (sem.week1_start || "").toString();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(week1)) continue;

    var breakStart = (sem.break_start || "").toString();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(breakStart)) breakStart = ""; // null -> no break

    var breakWeeks = parseInt(sem.break_weeks, 10);
    if (isNaN(breakWeeks) || breakWeeks < 1) breakWeeks = 1;

    var teachingWeeks = parseInt(sem.teaching_weeks, 10);
    if (isNaN(teachingWeeks) || teachingWeeks < 1) teachingWeeks = 14;

    out.push({
      name: (sem.name || "").toString().slice(0, 60),
      week1_start: week1,
      break_start: breakStart,
      break_weeks: breakWeeks,
      teaching_weeks: teachingWeeks
    });
  }

  if (out.length === 0) {
    return jsonOut({ error: "Couldn't find the semester dates in that calendar." });
  }

  return jsonOut({ semesters: out });
}

// sourceText: the file's extracted text, sent back so the app can save it
// with each deadline (optional; omit for images).
function askIlmu(body, apiKey, sourceText) {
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

  var result = JSON.parse(cleaned);

  // New reply shape: {"summary":[...], "deadlines":[...]}.
  // Old deployments / occasional model drift: a plain deadlines array, still
  // accepted so the app never breaks.
  var out;
  if (Array.isArray(result)) {
    out = { summary: [], deadlines: result };
  } else if (result && Array.isArray(result.deadlines)) {
    out = { summary: Array.isArray(result.summary) ? result.summary : [], deadlines: result.deadlines };
  } else {
    return jsonOut({ error: "Unexpected AI reply format." });
  }

  // Text extracted server-side: pass it back so the app can save the source
  // with each deadline (capped to keep the reply small).
  if (sourceText) {
    out.source_text = sourceText.substring(0, 15000);
  }

  return jsonOut(out);
}

function jsonOut(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(
    ContentService.MimeType.JSON
  );
}
