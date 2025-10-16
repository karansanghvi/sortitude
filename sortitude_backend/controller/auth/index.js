const TrnUser = require("../../model/transaction/user");
const TrnMails = require("../../model/transaction/mails");
const isDate = require("../../util/isDate");

exports.postAuthorizeUser = async (req, res, next) => {
  if (!req.user.isNew) {
    // if the user is not new
    return res.status(200).json({
      available: true,
      processed: isDate(req.user.u_data_processed),
    });
  }
  res.status(200).json({
    available: false,
    processed: false,
  });
  // below lines of code will fetch and extract and store user's messages
  try {
    // 1. Get the user instance :
    const userInstance = await TrnUser.findOne({
      where: { u_id: req.user.u_id },
    });
    // Define the query to get emails from 3 months back
    let nextPageToken = null;
    // Initializing count, so that only 500 mails arrive at server;
    let count = 0;
    do {
      // incrementing count
      count++;
      let GmailAPI_URL = `https://www.googleapis.com/gmail/v1/users/me/messages?&maxResults=4`;
      if (nextPageToken) {
        GmailAPI_URL += `&pageToken=${nextPageToken}`;
      }
      // Fetch the list of messages from Gmail
      const response = await fetch(GmailAPI_URL, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${req.accessToken}`,
        },
      });

      const data = await response.json();
      const messagesLen = data.messages.length;
      if (!data.messages || !messagesLen) {
        console.log("No messages found.");
        return Promise.resolve(false);
      }
      console.log(data);

      // mapping data :
      const mappedData = data.messages.map((item) => ({
        u_id: req.user.u_id,
        mail_msg_id: item.id,
      }));

      await TrnMails.bulkCreate(mappedData);

      // check to exit loop and send confirmation to server
      if (count === 5) {
        break;
      }
      nextPageToken = data.nextPageToken || null;
    } while (nextPageToken); // continue until there's a next page token.

    // update the date field in user's row :
    await userInstance.update({
      u_data_fetched: Date.now(),
    });

    // ------------------- Here we extract the necessary information, using the mail ID.
    const mails = await TrnMails.findAll({
      where: {
        u_id: req.user.u_id,
      },
      attributes: ["mail_id", "mail_msg_id"],
    });

    console.log(mails);

    for (let i = 0; i < mails.length; i++) {
      const messageResponse = await fetch(
        `https://www.googleapis.com/gmail/v1/users/me/messages/${mails[i].mail_msg_id}`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${req.accessToken}`,
          },
        }
      );

      const messageData = await messageResponse.json();

      // Extract necessary headers and details
      const headers = messageData.payload.headers;
      const from =
        headers.find((header) => header.name === "From")?.value || "";
      const subject =
        headers.find((header) => header.name === "Subject")?.value || "";
      const internalDate = new Date(
        parseInt(messageData.internalDate)
      ).toISOString();

      // Decode the body
      const body = getBodyFromParts(messageData.payload.parts);

      // Determine labels and properties
      const labels = messageData.labelIds || [];
      const isRead = !labels.includes("UNREAD");
      const isStarred = labels.includes("STARRED");
      const isArchived = !labels.includes("INBOX");
      const isSpam = labels.includes("SPAM");

      // Determine category based on label
      const category_pattern = new RegExp("CATEGORY_");
      const category =
        labels.find((label) => category_pattern.test(label)) ||
        "CATEGORY_OTHER";

      // Add the email details to the array
      await TrnMails.update(
        {
          mail_from: from,
          mail_subject: subject,
          mail_date: internalDate,
          mail_body : body,
          mail_category: category,
          mail_isRead: isRead,
          mail_isStarred: isStarred,
          mail_isArchived: isArchived,
          mail_isSpam: isSpam,
        },
        {
          where: {
            u_id: req.user.u_id,
            mail_id: mails[i].mail_id,
            mail_msg_id: mails[i].mail_msg_id,
          },
        }
      );
    }

    // update the date field in user's row :
    await userInstance.update({
      u_data_processed: Date.now(),
    });
  } catch (error) {
    console.error("Error fetching emails:", error);
    return Promise.resolve(false);
  }
};

// Helper function to extract body from the parts
const getBodyFromParts = (parts) => {
  let body = "";
  if (!parts) return body;
  parts.forEach((part) => {
    if (part.body && part.body.data) {
      body += atob(part.body.data.replace(/-/g, "+").replace(/_/g, "/"));
    } else if (part.parts) {
      body += getBodyFromParts(part.parts);
    }
  });

  // 1. Remove HTML tags (including images, CSS, scripts, and inline styling)
  body = body.replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, '');  // Remove CSS
  body = body.replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, ''); // Remove JavaScript
  body = body.replace(/<[^>]+>/g, '');                             // Remove HTML tags

  // 2. Decode HTML entities like &nbsp;, &amp;, etc.
  body = body.replace(/&nbsp;/g, ' ')
            .replace(/&amp;/g, '&')
            .replace(/&lt;/g, '<')
            .replace(/&gt;/g, '>')
            .replace(/&#39;/g, "'")
            .replace(/&quot;/g, '"');

  // 3. Remove URLs and email addresses
  body = body.replace(/\bhttps?:\/\/\S+/gi, ''); // URLs
  body = body.replace(/\bwww\.\S+\.\S+/gi, '');  // Websites without protocol
  body = body.replace(/\b\S+@\S+\.\S+/gi, '');   // Email addresses

  // 5. Remove escape sequences like \n, \r, \t
  body = body.replace(/\\[nrt]/g, ' ');

  // 6. Remove multiple spaces and line breaks
  body = body.replace(/\s{2,}/g, ' ').replace(/(\r\n|\r|\n){2,}/g, '\n').trim();

  return body;

};
