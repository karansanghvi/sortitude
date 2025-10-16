const express = require('express');
const app = express();
const bodyParser = require('body-parser');
const corsControl = require('./middleware/corsControl');

// routers : 
const usersRouter = require('./routes/users');

// Database related imports : 
const sequelize = require('./util/database');
const TrnUser = require('./model/transaction/user');
const TrnMails = require('./model/transaction/mails');
const TrnSummary = require('./model/transaction/summary');
const TrnLabel = require('./model/transaction/label');
const TrnCategory = require('./model/transaction/category');
const StdEnum = require('./model/standard/enum');
const MstLabel = require('./model/master/label');
const isDate = require('./util/isDate')


app.use(corsControl)
app.use(bodyParser.json({limit:'2mb'}));

app.use('/sortitude/users', usersRouter);

app.use((error, req, res, next) => {
    console.log("\n\n", error, '\n\n');
    const status = error.status || 500;
    const message = error.message || "Problem at server end";
    res.status(status).json({ message: message });
})

TrnUser.hasMany(TrnMails,{foreignKey:{name:'u_id'}, onDelete:'CASCADE', as : 'mail'});
TrnMails.belongsTo(TrnUser,{foreignKey:{name:'u_id'}, as : 'mail'});
// TrnMails.hasMany(TrnCategory,{foreignKey:{name:'mail_id'}, onDelete:'CASCADE'});
// TrnCategory.belongsTo(TrnMails,{foreignKey:{name:'mail_id'}});
// TrnMails.hasMany(TrnSummary,{foreignKey:{name:'mail_id'}, onDelete:'CASCADE'});
// TrnSummary.belongsTo(TrnMails,{foreignKey:{name:'mail_id'}});

sequelize.sync({alter : false})
.then(() => {
    app.listen(3000);  
})



