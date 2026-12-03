// DueDue AI backend — Google Apps Script web app.
//
// Setup (copy this file into script.google.com):
//   1. Deploy > New deployment > Web app. Execute as: Me. Access: Anyone.
//   2. Copy the /exec URL into AI_URL at the top of app.js.
//   3. Project Settings > Script properties > add ILMU_API_KEY with your key.
//      NEVER paste the key itself into this file.

var ILMU_API_URL = "https://api.ilmu.ai/anthropic/v1/messages";
var ILMU_MODEL = "ilmu-glm-5.3";

// Quick browser test: open the /exec URL and you should see this text.
function doGet() {
  return ContentService.createTextOutput("DueDue AI is running");
}

function doPost(e) {
  try {
    var payload = JSON.parse(e.postData.contents);
    var text = (payload.text || "").toString();
    var today = (payload.today || "").toString();
    if (!text) {
      return jsonOut({ error: "No text provided." });
    }

    var apiKey = PropertiesService.getScriptProperties().getProperty("ILMU_API_KEY");
    if (!apiKey) {
      return jsonOut({ error: "Missing ILMU_API_KEY script property." });
    }

    var systemPrompt =
      "You find assignment deadlines in messages from lecturers. " +
      "Find every assignment, test, quiz, presentation or event deadline in the text. " +
      "Today's date is given to you; convert relative dates like 'next Friday' or 'tomorrow' " +
      "to real dates in YYYY-MM-DD format. " +
      "For 'Week N' references: Week 1 starts Monday 2026-10-05, and the mid-semester break " +
      "2026-11-09 to 2026-11-15 is NOT counted as a week (so Week 6 starts 2026-11-16). " +
      "Estimate Week N dates as the Monday of that week unless the text gives a specific day. " +
      "Reply ONLY with a JSON array, no other text, in this exact shape: " +
      '[{"subject":"","title":"","type":"assignment|test|quiz|presentation|event","due_date":"YYYY-MM-DD","due_time":"HH:MM or null","notes":""}] ' +
      "Use the subject code when the text has one. Put useful extra details (submission method, " +
      "venue, weight) in notes. If nothing is found, reply [].";

    var body = {
      model: ILMU_MODEL,
      max_tokens: 1500,
      system: systemPrompt,
      messages: [
        {
          role: "user",
          content: "Today's date is " + today + ".\n\nText:\n" + text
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
  } catch (err) {
    return jsonOut({ error: String(err && err.message ? err.message : err) });
  }
}

function jsonOut(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(
    ContentService.MimeType.JSON
  );
}
