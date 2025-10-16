const moment = require('moment');

module.exports = (date) => {
  // checks if the given string is date or not
  if(!date) return false;  
  // return moment(date, "YYYY-MM-DD", true).isValid(); // returns true or false based on format
  return moment(date, "YYYY-MM-DDTHH:mm:ss.sssZ", true).isValid(); // returns true or false based on format
};
