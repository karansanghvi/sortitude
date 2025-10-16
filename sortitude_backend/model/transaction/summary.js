const {DataTypes} = require('sequelize');
const sequelize = require('../../util/database');

const TrnSummary = sequelize.define('trn_summary',{
    sum_text:{
        type:DataTypes.STRING(1000),
    }
},{
    tableName : 'trn_summary',
    timestamps:false
});

module.exports = TrnSummary;