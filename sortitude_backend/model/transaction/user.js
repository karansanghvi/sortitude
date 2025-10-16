const {DataTypes} = require('sequelize');
const sequelize = require('../../util/database');

const TrnUser = sequelize.define('trn_user',{
    u_id : {
        type : DataTypes.INTEGER,
        primaryKey : true,
        autoIncrement:true
    },
    u_email:{
        type:DataTypes.STRING(100),
        unique:true
    },
    u_last_action:{
        type:DataTypes.DATE,
    },
    u_data_fetched:{ // received previous messages : 
        type:DataTypes.DATE,
    },
    u_data_processed:{
        type:DataTypes.DATE,
    },
    u_last_msg_id:{
        type:DataTypes.STRING(20) 
    },
    u_label_created:{
        type:DataTypes.DATE,
    }
},{
    tableName : 'trn_user',
    updatedAt : false,
    createdAt : 'u_created_at'
});

module.exports = TrnUser;
