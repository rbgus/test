const cron = require("node-cron");
const { reservationDataList } = require('./util.js')

exports.apiScheduler = function(){
    cron.schedule("*/10 * * * *", async () => {
        //const result = await reservationDataList();
    });
}

