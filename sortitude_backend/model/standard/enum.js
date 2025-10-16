const {DataTypes} = require('sequelize');
const sequelize = require('../../util/database');

const StdEnum = sequelize.define('std_enum',{
    std_id : {
        type : DataTypes.INTEGER,
        primaryKey : true,
    },
    std_type:{
        type:DataTypes.STRING(50),
        primaryKey : true,
    },
    std_value:{
        type:DataTypes.STRING(50),
    },
},{
    tableName : 'std_enum',
    timestamps : false
});

module.exports = StdEnum;
