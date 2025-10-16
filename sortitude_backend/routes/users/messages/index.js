const express = require("express");
const router = express.Router();
const segregateRouter = require('./segregate');
const messagesController = require('../../../controller/messages');
const checkPrevMailsFetched = require("../../../middleware/checkPrevMailsFetched");

router.post('/store', messagesController.createMessageStorage, checkPrevMailsFetched, messagesController.postStoreMessage);
router.put('/stored', messagesController.createMessageStorage, messagesController.putMessageIdsStored);
router.get('/from', messagesController.createMessageStorage, messagesController.getAfterDate);
router.get('/processed', messagesController.createMessageStorage, messagesController.getIsProcessed);


// router.use('/segregate', messagesController.createMessageStorage, segregateRouter);



module.exports = router;