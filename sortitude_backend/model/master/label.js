const {DataTypes} = require('sequelize');
const sequelize = require('../../util/database');

const MstLabel = sequelize.define('mst_label',{
    lbl_id : {
        type : DataTypes.INTEGER,
        primaryKey : true,
    },
    lbl_value:{
        type:DataTypes.STRING(50),
    },
    lbl_color:{
        type:DataTypes.STRING(10),
    },
    lbl_desc:{
        type:DataTypes.STRING(500),
    }
},{
    tableName : 'mst_label',
    timestamps : false
});

module.exports = MstLabel;
