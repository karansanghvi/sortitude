const {DataTypes} = require('sequelize');
const sequelize = require('../../util/database');

// ,'from', 'subject', 'date', 'body', 'category', 'isRead', 'isStarred', 'isArchived', 'isSpam'
const TrnMails = sequelize.define('trn_mails',{
    mail_id : {
        type : DataTypes.INTEGER,
        primaryKey : true,
        autoIncrement:true
    },
    mail_msg_id:{
        type:DataTypes.STRING(50),
    },
    mail_from:{
        type:DataTypes.STRING(150),
    },
    mail_subject:{ // received previous messages : 
        type:DataTypes.STRING(150),
    },
    mail_date:{
        type:DataTypes.DATE,
    },
    mail_body:{
        type:DataTypes.TEXT 
    },
    mail_category:{ // received previous messages : 
        type:DataTypes.STRING(100)
    },
    mail_isRead:{ // received previous messages : 
        type:DataTypes.BOOLEAN,
    },
    mail_isStarred:{ // received previous messages : 
        type:DataTypes.BOOLEAN,
    },
    mail_isArchived:{ // received previous messages : 
        type:DataTypes.BOOLEAN,
    },
    mail_isSpam:{ // received previous messages : 
        type:DataTypes.BOOLEAN,
    },
    mail_label:{
        type:DataTypes.SMALLINT
    },
    mail_summary:{
        type:DataTypes.STRING(1000)
    }
},{
    tableName : 'trn_mails',
    timestamps : false,
});

module.exports = TrnMails;
