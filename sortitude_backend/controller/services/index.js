const { isDate } = require("moment");
const MstLabel = require("../../model/master/label");
const TrnLabel = require("../../model/transaction/label");
const TrnUser = require("../../model/transaction/user");
const TrnMails = require("../../model/transaction/mails");
require("dotenv").config();
const { Op } = require("sequelize");
const OpenAI = require("openai");
const openai = new OpenAI({
  apiKey: process.env.API_KEY,
});

exports.postCategorizeMails = async (req, res, next) => {
  try {
    const labels = await MstLabel.findAll();
    if (!isDate(req.user.u_label_created)) {
      // 1. Get all the labels data from mst_label

      // 2.
      for (let i = 0; i < labels.length; i++) {
        const url = "https://gmail.googleapis.com/gmail/v1/users/me/labels";

        // Define the label data with color settings
        const labelData = {
          name: labels[i].dataValues.lbl_value,
          labelListVisibility: "labelShow",
          messageListVisibility: "show",
          // color: {
          //     textColor: '#FFFFFF',         // Text color of the label
          //     backgroundColor: labels[i].dataValues.lbl_color // Background color of the label
          // }
        };

        // Make the POST request to create the label
        const response = await fetch(url, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${req.accessToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(labelData),
        });

        if (!response.ok) {
          console.log(response);
          throw new Error(
            `Failed to create label: ${labels[i].dataValues.lbl_value} - ${response.status} ${response.statusText}`
          );
        }

        const createdLabel = await response.json();
        console.log(
          `Label created: ${createdLabel.name}, ID: ${createdLabel.id}`
        );
        await TrnLabel.create({
          lbl_id: labels[i].dataValues.lbl_id,
          u_id: req.user.u_id,
          label_id: createdLabel.id,
        });
      }
      // update after the for loop ends
      await TrnUser.update(
        {
          u_label_created: Date.now(),
        },
        {
          where: {
            u_id: req.user.u_id,
          },
        }
      );
    }

    res.status(200).json({message : "Categorizing your mails in the background, kindly refresh the page to see the changes taking place."});

    do {
      try {
        // ---------------- From here we categorize the mails :
        // 1. get all the mails whose label column is null:
        const unlabeled_mails = await TrnMails.findAll({
          attributes: ["mail_id", "mail_msg_id", "mail_subject", "mail_body"],
          where: {
            u_id: req.user.u_id,
            mail_label: {
              [Op.is]: null,
            },
          },
          limit: 20,
        });

        // if there are no mails left to categorize
        if (!unlabeled_mails || !unlabeled_mails.length) {
          console.log("breaking from loop ");
          break;
        }

        const mailJsonString = JSON.stringify(unlabeled_mails);
        const labelsJsonString = JSON.stringify(labels);

        // 2. Prepare the prompt.
        const prompt = `
    Mails in JSON format : ${mailJsonString} .
    clean the 'mail_subject' and 'mail_body' before using it, and 'mail_id' to be used later.
    The list of categories in JSON : ${labelsJsonString} .
    'lbl_value' is name of the category, 'lbl_desc' is its description. 'lbl_id' to be used later.
    use 'mail_subject' and 'mail_body' to understand in which of the given category does the mail fall in.
    return a json string which contains a list of objects,
    where each object has the 'mail_id' and the 'lbl_id' of the 'lbl_value' in which the mail falls in.
    so the response will be of example [{"mail_id":1001, "lbl_id":7}].
    make sure that the mail falls under one of the mentioned category, and assign its appropriate lbl_id.
    Also, only return the list, without any explanation or a name to the array(like \`\`\`json[]\`\`\`), or any other characters .
    Send response like : 
    "[
      {"mail_id":1022, "lbl_id":3},
      {},
      ...
    ]"
    `;
        // 3. Define the request payload
        // Configure the fetch request
        const response = await openai.chat.completions.create({
          model: "gpt-4o",
          messages: [{ role: "user", content: prompt }],
        });

        let mail_label_match = response.choices[0].message.content;
        console.log(mail_label_match);
        if(mail_label_match[0] === '`'){
          mail_label_match = mail_label_match.slice(7, mail_label_match.length-3)
        }
        console.log(mail_label_match);

        // parsing the JSON response:
        const labelled_mails = JSON.parse(mail_label_match);
        console.log(labelled_mails);

        // get the label_id's from trn_label:
        const user_labels = await TrnLabel.findAll({
          attributes: ["lbl_id", "label_id"],
          where: {
            u_id: req.user.u_id,
          },
        });
        for (let i = 0; i < labelled_mails.length; i++) {
          // 1. update the label in the database.
          await TrnMails.update(
            {
              mail_label: labelled_mails[i].lbl_id,
            },
            {
              where: {
                u_id: req.user.u_id,
                mail_id: labelled_mails[i].mail_id,
              },
            }
          );

          // 2. replace lbl_id with label_id
          const label_id = user_labels.find(
            (lbl) => labelled_mails[i].lbl_id === lbl.lbl_id
          ).label_id;
          // 3. replace mail_id with mail_msg_id:
          const message_id = unlabeled_mails.find(
            (mail) => labelled_mails[i].mail_id === mail.mail_id
          ).mail_msg_id;

          // 4. and finally add label to message :
          await addLabelToMessage(req.accessToken, message_id, label_id);
        }
      } catch (err) {
        console.log(err);
      }
    } while (true);

  } catch (err) {
    console.log(err);
  }
};

exports.postSummarizeMails = async (req, res, next) => {
  try {
    res.status(200).json({message : "Summarizing your mails in the background, kindly refresh the page to see the changes taking place."});

    do {
      try {
        // ---------------- From here we categorize the mails :
        // 1. get all the mails whose label column is null:
        const unlabeled_mails = await TrnMails.findAll({
          attributes: ["mail_id", "mail_subject", "mail_body"],
          where: {
            u_id: req.user.u_id,
            mail_summary: {
              [Op.is]: null,
            },
          },
          limit: 20,
        });

        // if there are no mails left to categorize
        if (!unlabeled_mails || !unlabeled_mails.length) {
          console.log("breaking from loop ");
          break;
        }

        const mailJsonString = JSON.stringify(unlabeled_mails);

        // 2. Prepare the prompt.
        const prompt = `
    Mails in JSON format : ${mailJsonString} .
    clean the 'mail_body' before using it, and 'mail_id' to be used later.
    give the summary of each 'mail_body'.
    return a json string which contains a list of objects,
    where each object has the 'mail_id' and the 'mail_summary' of the respective 'mail_body'.
    so the response will be of example [{"mail_id":1001, "mail_summary":"the respective mail_body's summary..."}].
    Also, only return the the list, without any explanation or a name to the array(like \`\`\`json[]\`\`\`), or any other characters .
    send response like : 
    "[
      {"mail_id":1022, "mail_summary":"the respective mail_body's summary..."},
      {},
      ...
    ]"
    `;
        // 3. Define the request payload
        // Configure the fetch request
        const response = await openai.chat.completions.create({
          model: "gpt-4o",
          messages: [{ role: "user", content: prompt }],
        });
        let mail_summary = response.choices[0].message.content;
        console.log(mail_summary);
        if(mail_summary[0] === '`'){
          mail_summary = mail_summary.slice(7, mail_summary.length-3)
        }
        console.log(mail_summary);
        // parsing the JSON response:
        const summarized_mails = JSON.parse(mail_summary);
        console.log(summarized_mails);

        for (let i = 0; i < summarized_mails.length; i++) {
          // 1. update the label in the database.
          await TrnMails.update(
            {
              mail_summary: summarized_mails[i].mail_summary,
            },
            {
              where: {
                u_id: req.user.u_id,
                mail_id: summarized_mails[i].mail_id,
              },
            }
          );
        }
      } catch (err) {
        console.log(err);
      }
    } while (true);

  } catch (err) {
    console.log(err);
  }
};

exports.getSummaryData = async (req, res, next) => {
  try {
    const search = req?.query?.search;
    // 1. get those rows with summary mail_id, mail_subject, mail_summary.

    let mailSummary = await TrnMails.findAll({
      attributes:['mail_id', 'mail_subject', 'mail_summary'],
      where:{
        u_id : req.user.u_id,
        mail_summary:{
          [Op.not] : null
        },
        mail_subject:{
          [Op.like] : `%${search}%`
        }
      },
      
    });
    if(!mailSummary || !mailSummary.length){
      mailSummary = null;
    }    

    res.status(200).json({
      mailSummary : mailSummary
    });
  } catch (err) {
    next(err);
  }
}

// Function to add a label to a Gmail message
async function addLabelToMessage(accessToken, messageId, labelId) {
  const url = `https://gmail.googleapis.com/gmail/v1/users/me/messages/${messageId}/modify`;

  // Define the data to add the label to the message
  const labelData = {
    addLabelIds: [labelId], // Adding the label by its ID
    removeLabelIds: [], // We're not removing any labels
  };

  // Make the POST request to modify the message
  const response = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(labelData),
  });

  // Handle the response
  if (response.ok) {
    console.log(
      `Label with ID '${labelId}' added to message '${messageId}' successfully.`
    );
  } else {
    const errorText = await response.text();
    console.error(
      `Error adding label to message: ${response.status} - ${errorText}`
    );
  }
}
