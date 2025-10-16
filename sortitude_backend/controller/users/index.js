const TrnUser = require("../../model/transaction/user");
const TrnMails = require("../../model/transaction/mails");
const MstLabel = require("../../model/master/label");
const { Op } = require("sequelize");
const sequelize = require("../../util/database");


exports.verifyUser = async (req, res, next) => {
  try {
    const bearerToken = req.get("Authorization");
    if (!bearerToken) {
      const err = new Error("No Authorization Token");
      err.status = 404;
      return next(err);
    }
    const accessToken = bearerToken.split(" ")[1];

    // 1. verify users email :
    const response = await fetch(
      "https://www.googleapis.com/oauth2/v1/userinfo?alt=json",
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      }
    );

    // Parse the response JSON
    const data = await response.json();

    // check if response is okay:
    if (!response.ok) {
      throw new Error("Request cannot be processed, problem with user authentication");
    }
    req.user_email = data.email;
    req.accessToken = accessToken
    next();
  } catch (err) {
    next(err);
  }
};

exports.checkUserEntry = async (req, res, next) => {
  try {
    const email = req?.user_email;
    if (!email) {
      const err = new Error("Data unavailable, email not found");
      err.status = 404;
      throw new Error();
    }

    // check for the email's entry in the database :
    const userEntry = await TrnUser.findOne({
      where: { 
        u_email: email
      }
    });
    if(!userEntry){ // if there is no user entry : 
      // then create a new entry : 
      const newUser = await TrnUser.create({
        u_email : email,
        u_last_action : Date.now()
      });
      req.user = newUser.dataValues;
      req.user.isNew = true;
    }else{ // if entry already present : 
      req.user = userEntry.dataValues;
      // then simply update the u_last_action:
      await TrnUser.update({
        u_last_action : Date.now()
      }, {
        where : {
          u_email : email,
          u_id : userEntry.dataValues.u_id
        }
      });         
      req.user.isNew = false;
    }
    // in any case, we go to next action : 
    next();
    
  } catch (err) {
    next(err);
  }
};

exports.getUser = async (req, res, next) => {
  try {
    res.status(200).json({
      ...req.user,
      available : !req.user.isNew
    });
  } catch (err) {
    next(err);
  }
}


exports.getData = async (req, res, next) => {
  try {
    // 1. get those rows with summary mail_id, mail_subject, mail_summary.
    let mailSummary = await TrnMails.findAll({
      attributes:['mail_id', 'mail_subject', 'mail_summary'],
      where:{
        u_id : req.user.u_id,
        mail_summary:{
          [Op.not] : null
        }
      }
    });
    if(!mailSummary || !mailSummary.length){
      mailSummary = null;
    }
    console.log(mailSummary);
    
    // 2. get the details with raw queries.
    let labelDetails = await sequelize.query(`
      SELECT mst_label.lbl_value, COUNT(trn_mails.mail_label) AS count
      FROM trn_mails
      LEFT JOIN mst_label ON trn_mails.mail_label = mst_label.lbl_id
      GROUP BY trn_mails.mail_label;
    `);

    if(!labelDetails[0].length){
      labelDetails = null;
    }else{
      labelDetails = labelDetails[0]
    }

    res.status(200).json({
      mailSummary : mailSummary,
      labelDetails : labelDetails
    });
  } catch (err) {
    next(err);
  }
}