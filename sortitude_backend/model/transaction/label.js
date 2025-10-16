const {DataTypes} = require('sequelize');
const sequelize = require('../../util/database');

const TrnLabel = sequelize.define('trn_label',{
    u_id:{
        type:DataTypes.SMALLINT,
    },
    lbl_id : { // mst_label_id
        type:DataTypes.SMALLINT,
    },
    label_id : {
        type:DataTypes.STRING(50),
    }
},{
    tableName : 'trn_label',
    timestamps:false
});

module.exports = TrnLabel;