const {DataTypes} = require('sequelize');
const sequelize = require('../../util/database');

const TrnCategory = sequelize.define('trn_category',{
    lbl_id : {
        type : DataTypes.SMALLINT,
    }
    // mail id and user id are foreign keys.
},{
    tableName : 'trn_category',
    timestamps:false,
});

module.exports = TrnCategory;
