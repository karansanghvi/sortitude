const isDate = require('../util/isDate');

module.exports = async (req, res, next) => {
    try {
        // if u_rec_prev_msg is a date, then 
        if(isDate(req.user.u_data_fetched)) {
            req.user.appendFromTop = true;
        }else{
            req.user.appendFromTop = false;
        }
        next();
    } catch (err) {
        if(!err.message) err.message = "Problem while processing mail";
        err.status = 401;
        next(err);
    }
}