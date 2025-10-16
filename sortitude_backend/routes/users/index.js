const express = require("express");
const router = express.Router();
const messagesRouter = require('./messages');
const authRouter = require('./auth');
const servicesRouter = require('./services');
const usersController = require('../../controller/users');

router.use('/auth', usersController.verifyUser, usersController.checkUserEntry, authRouter);

router.get('/', usersController.verifyUser, usersController.checkUserEntry, usersController.getUser);

router.get('/data', usersController.verifyUser, usersController.checkUserEntry, usersController.getData);



// route : /users/messages/
router.use('/messages', usersController.verifyUser, usersController.checkUserEntry, messagesRouter);


// route : /users/services/
router.use('/services', usersController.verifyUser, usersController.checkUserEntry, servicesRouter);

module.exports = router;