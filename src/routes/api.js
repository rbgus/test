const axios = require("axios");
const Joi             = require('joi');

const api = require('express').Router();
const moment  = require('moment');
const ONE_CLICK_HOST = process.env.ONECLICK_HOST;
const { validatorOutput } = require('../utils/validator');
const { reservationDataList } = require('../utils/util');
// const { sendReservationSms  } = require("../utils/util.js");

const mybatisMapper = require('mybatis-mapper');  //매핑할 마이바티스
const getDbPool = require('../utils/db_pool');


const _HEADERS        = { "headers" : { 'Content-Type' : 'application/json' } };
const DOCTOR_UID = process.env.DOCTOR_UID;
//헤더 미들웨어
api.use((req, res, next) => {
    //mybatisMapper.createMapper(['./mapper/vwPatient.xml' ,'./mapper/vwAppTime.xml' ]);  
    next();
});

// api.get("/test/test" ,async (req, res) => {
//     const result = await reservationDataList();

//     return res.json({"status" : result});
// });

api.post("/api/iproDataLoad", async (req, res) => {
    // mybatisMapper.createMapper(['./mapper/vwPatient.xml' ,'./mapper/vwAppTime.xml' ]);  
    // let startDate = moment().format('YYYYMMDD');
    // let endDate = moment().add( 14 , 'days').format('YYYYMMDD');

    // var param = {};
    // param.reservationStartDate = startDate;
    // param.reservationEndDate = endDate;
    
    // const db_pool = await getDbPool();
    // const queryCheck = mybatisMapper.getStatement(
    //     'vwAppTime',
    //     'selectIproList',
    //     param,
    //     res.locals.mybatisSettingFormat
    // );

    // const rst = await db_pool.request().query(queryCheck);
    // const list = rst.recordset;

    const result = await reservationDataList(list);

    return res.json({"status" : result});
})

module.exports = api;