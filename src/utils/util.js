const axios = require("axios")
const crypto 		= require('crypto');
const moment  = require('moment');
const _HOSPITAL = '466';
const getDbPool = require('../utils/db_pool');
require('dotenv').config();

const path = require('path');
const net = require('net');
const dotenv        = require('dotenv');
const { v4: uuidv4 } = require('uuid');

const mybatisMapper = require('mybatis-mapper');  //매핑할 마이바티스

const HEADERS        = { "headers" : { 'Content-Type' : 'application/json' } };
const _HEADERS        = { "headers" : { 'accept' : 'application/json' } };
HEADERS.headers.Authorization = process.env.AUTH_TOKEN


// const _SENDSMS         = process.env.SEND_SMS;
// const ICODE_KEY        = process.env.ICODE_KEY;
// const ICODE_HOST       = process.env.ICODE_HOST;
// const ICODE_PORT       = process.env.ICODE_PORT;


// exports.sendReservationSms = async function (param){
// 	return new Promise((resolve, reject) => {
// 		const clinicTitle = param.clinicTitle+'\n' || '';

// 		//const title = "[이살리는치과 선릉역점 예약 확인]";
// 		//const msg = `${param.custName}님\n${param.reservationDt}\n${clinicTitle}예약이 완료되었습니다.\n- 병원 이용 안내\nhttps://save-teeth.com/reservation/guide\n\n- 예약일 변경 및 취소는 전화로 부탁드립니다.\n02-555-2854`;

// 		const payload = {
// 			key: ICODE_KEY,
// 			tel: param.custTelno,
// 			cb: _SENDSMS,
// 			msg: param.msg,
// 			title: param.title || "제목 없음",
// 			date: null,
// 			charset: "utf-8"
// 		};

// 		const jsonString = JSON.stringify(payload);
// 		const jsonLength = Buffer.byteLength(jsonString, 'utf8');
// 		const lengthStr = jsonLength.toString().padStart(4, '0');
// 		const header = `06${lengthStr}`;
// 		const message = header + jsonString;
// 		// 소켓 생성
// 		const client = new net.Socket();
// 		client.setTimeout(5000);
// 		client.connect(ICODE_PORT, ICODE_HOST, () => {
// 			console.log(`서버에 연결됨: ${ICODE_HOST}:${ICODE_PORT}`);
// 			client.write(message);
// 		});

// 		let responseData = '';

// 		let resolved = false;
// 		client.on('data', (data) => {
// 			responseData += data.toString();
// 			console.log(`받은 데이터: ${data.toString()}`);

// 			if (!resolved && responseData.length >= 2) {
// 				const resultCode = responseData.substring(0, 2);
// 				resolve(resultCode);
// 				resolved = true;
// 				client.destroy();
// 			}
// 		});

// 		client.on('end', () => {
// 			console.log('서버 연결 종료');
// 			// 응답 코드 추출 (처음 2자리)
// 			if (responseData.length >= 2) {
// 				const resultCode = responseData.substring(0, 2);
// 				resolve(resultCode);
// 			} else {
// 				reject(new Error('유효하지 않은 응답 데이터'));
// 			}
// 			client.destroy();
// 		});

// 		client.on('error', (err) => {
// 			console.error('소켓 오류:', err.message);
// 			resolved = true;
// 			reject(err);
// 		});

// 		client.on('timeout', () => {
// 			console.error('연결 타임아웃');
// 			client.destroy();
// 			resolved = true;
// 			reject(new Error('연결 타임아웃'));
// 		});

// 		client.on('close', (hadError) => {
// 			if (hadError) {
// 				console.error('소켓이 오류로 인해 닫혔습니다.');
// 				resolved = true;
// 			} else {
// 				console.log('소켓이 정상적으로 닫혔습니다.');
// 			}
// 		});
// 	});
// }

exports.reservationDataList = async () => {
    console.log("10 Minute Scheduler Running / Time : ", moment().format('YYYYMMDD'));
    try{

        mybatisMapper.createMapper(['./mapper/vwPatient.xml' ,'./mapper/vwAppTime.xml' ]);  

        let startDate = moment().format('YYYYMMDD');
        let endDate = moment().add( 14 , 'days').format('YYYYMMDD');

        var param = {};
        let dataList = [];

        param.reservationStartDate = startDate;
        param.reservationEndDate = endDate;
        param.hospitalSeq = _HOSPITAL;

        const db_pool = await getDbPool();
        const queryCheck = mybatisMapper.getStatement(
            'vwAppTime',
            'selectIproList',
            param,
            // res.locals.mybatisSettingFormat
        );

        const rst = await db_pool.request().query(queryCheck);
        let oneList = rst.recordset;

        if(oneList.length == 0){
            return '501';
        }

        //api 저장된 데이터 
        await axios.post("https://ddcapi.minishtech.net/payment/selectReserveRangeDate", param, HEADERS ).then((result) => {  
            if(result.data.code === '200' ){ //성공시 
                dataList = result.data.data;
            }
            return;
        // await axios.post("http://localhost:8052/payment/selectReserveRangeDate", param, HEADERS ).then((result) => {  
            if(result.data.code === '200' ){ //성공시 
                dataList = result.data.data;
            }
        }).catch((err) => {
            console.log(err);
            return '400';
        });

        // 접수인거만 , 휴대폰 번호 있는거만 가져와서 비교함
        var list =  oneList.filter(item => !(item.phone ==null || item.phone == '') && (item.ChangeType == '예약' || item.ChangeType == '예약접수' )); 

        //return false;
        if(list.length == 0){
            return '501';
        }

        var upRslt = new Array();    //수정용
        var noRslt = new Array();    //없는거

        if(list.length != 0){
            if(dataList.length != 0){   //저장된거 있는 경우 비교 후 insert
                list.forEach((one) => {
                    var chk = 0;
                    dataList.forEach((data,i,arr2) => {
                        if(one.name == data.custName && one.phone.replaceAll("-","") == data.custTelno && one.AppDate+" "+ one.AppTime == data.counselDate.replaceAll("-","")+" "+data.counselTimezoneNm){  //정보 같은 경우 
                            // if(one.rsvStatus == '1' && data.counselRequestStsCd != '10'){   //아이프로에서 등록 이고 디비에는 저장이 아닌경우 
                            //     one.counselRequestStsCd = '10';
                            //     one.hospitalSeq = _HOSPITAL;
                            //     one.custName = one.name;
                            //     one.custTelno = one.phone;
                            //     one.doctorUid= one.doctorUid;
                            //     upRslt.push(one);
                            // }else if(one.rsvStatus == '3' && !(data.counselRequestStsCd == '11' || data.counselRequestStsCd == '12')){ //아이프로에서 취소 디비에는 취소가 아닌경우 
                            //     one.counselRequestStsCd = '12';
                            //     one.hospitalSeq = _HOSPITAL;
                            //     one.custName = one.name;
                            //     one.custTelno = one.phone;
                            //     one.doctorUid= one.doctorUid;
                            //     upRslt.push(one);
                            // }else if(one.doctorUid != data.doctorUid ){ //의사 정보 다른경우
                            //     one.counselRequestStsCd = '12';
                            //     one.hospitalSeq = _HOSPITAL;
                            //     one.custName = one.name;
                            //     one.custTelno = one.phone;
                            //     one.doctorUid= one.doctorUid;
                            //     upRslt.push(one);
                            // }
                            chk++;
                        }else{
                            if(chk == 0 && (i+1) == dataList.length){
                                noRslt.push(one);
                            }
                        }
                    });
                });
            }else{  //저장 데이터 없는 경우 전부 insert
                noRslt = list;
            }
        }
        // return false;

        param = {};
        if(noRslt.length == 0){
            return "501";
        }else if(noRslt.length != 0){ //아이프로에만 잇는 데이터
            noRslt.forEach((data) => {
                data.hospitalSeq = _HOSPITAL;
                data.address         = "";
                data.snsUrl          = "";

                if(data.ChangeType == '예약접수'){
                    data.exType = 'P';
                }else {
                    data.exType     = 'N';
                }
                
                data.custName = data.name;
                
                if(data.phone != '-'){
                    data.custTelno = data.phone.replaceAll("-", "");
                }else{
                    data.custTelno = data.phone;
                }

                if(data.Doctor == '김성호'){  //김성호 
                    data.eventSeq = '585';
                }else if(data.Doctor == '김은진'){    //김은진
                    data.eventSeq = '588';
                }
                
                if(data.TreatmentKind == '신환'){
                    data.custType = 'N';
                }else{
                    data.custType = 'O';
                }

                data.counselRequestDt  =data.AppDate.replace(/(\d{4})(\d{2})(\d{2})/, '$1-$2-$3');
                data.counselTimezoneCd = data.AppTime.replaceAll(":", "");

                data.memo = data.Todo ; 
                data.pntUid = data.pnt_id;
                // data.rsvIdentifyUid  = data.identifyUid;
                data.questionId = this.makeid(10);

                data.counselRequestStsCd = '10';
                // if(data.rsvStatus == '3'){
                //     data.counselRequestStsCd = '12';
                // }else{
                //     data.counselRequestStsCd = '10';
                // }
            });
        }
        console.log(noRslt);

        return false;
        
        if(noRslt.length != 0){ //신규데이터 
            param.dataList = noRslt;
            await axios.post("https://ddcapi.minishtech.net/payment/oneClickDataSave", param, HEADERS ).then((result) => {  
                return;
            // await axios.post("http://localhost:8052/payment/oneClickDataSave", param, _HEADERS ).then((result) => {  
            }).catch((err) => {
                console.log(err);
                return '400';
            })
        }

        /*
        if(upRslt.length != 0){ //상태 수정
            param.dataList = upRslt;
            await axios.post("https://ddcapi.minishtech.net/payment/oneClickDataUpdate", param, HEADERS ).then((result) => {  
                return;
            // await axios.post("http://localhost:8052/payment/oneClickDataUpdate", param, _HEADERS ).then((result) => {  
                // console.log(result);
            }).catch((err) => {
                console.log(err);
                return '400';
            })
        }
        */

        //알림톡발송 주석 
        // param = {};
        // if(noRslt.length != 0){
            // const pfId = "KA01PF241230005229391c3kcX4BRv9f";
            // const apiKey = 'NCS3X3SJFQYIGZ4X';
            // const apiSecret = '7E3X2H35BLJCS6URJIICPJOL7LBIETQF';
            // const salt = uuidv4();
            // const date = new Date().toISOString();
            // // Signature 계산
            // const hmac = crypto.createHmac('sha256', apiSecret);
            // hmac.update(date + salt);
            // const signature = hmac.digest('hex');

            // const authHeader = `HMAC-SHA256 apiKey=${apiKey}, date=${date}, salt=${salt}, signature=${signature}`;
            
            // for(var i=0;i<noRslt.length;i++){
            //     var tmp = noRslt[i];

            //     tmplKey = "KA01TP250331074150517L3uaSCXdJD5";
            //     var variables ={
            //         "#{고객명}" : tmp.custName
            //         ,"#{예약일}" : tmp.rsvDate.split(" ")[0]+","
            //         ,"#{예약시간}" : tmp.rsvDate.split(" ")[1]
            //     }

                // axios.post('https://api.solapi.com/messages/v4/send', {
                //     message: {
                //         to: tmp.custTelno,
                //         // to: "01040152846",
                //         // from:  "010-5263-2854",
                //         from :  "025552854",
                //         kakaoOptions: {
                //             pfId: pfId,
                //             templateId: tmplKey,
                //             variables: variables
                //         },
                //     },
                // },
                // {
                //     headers: {
                //         Authorization : authHeader,
                //         'Content-Type': 'application/json'
                //     }
                // }).then(response => {
                //     return true;
                // }).catch(error => {
                //     //console.log(error.response.data);
                //     return false;
                // });

                // const title = "[ 예약 확정 안내 ]";
                // const msg = `[ 예약 확정 안내 ]\n${tmp.custName}님 안녕하세요 이살리는 치과 선릉점 입니다 :)\n\n<${tmp.rsvDate}> 예약입니다.\n\n처음 방문하신 분이나 앓고 계신 질병, 약물 투약 내용에 변경이 생기신 분들은 문진서 작성 부탁 드리겠습니다.\nhttps://save-teeth.com/q/${tmp.questionId}\n\n과잉 없는 진료\n통증 없는 진료\n해가 없는 진료\n저의 3가지 신념입니다.\n\n하루만에 끝나는 원데이 치료로,\n소중한 시간과 치아 건강까지 지켜 드리겠습니다.\n\n예약시간보다 10분 정도 여유롭게 도착해주시면 감사하겠습니다.\n당일 내원이 어려운 경우, 아래 링크로 연락주시면 변경 도와드릴게요.\n\n네이버 : https://naver.me/G0DW9or6\n홈페이지 : https://save-teeth.com\n카카오톡 : https://pf.kakao.com/_rlNun\n전화번호 : 02-555-2854\n\n* 주차는 불가합니다. 가급적 대중교통을 이용해주세요.\n자차로 내원하셔야 하는 경우, 근처 주차장 이용 바랍니다.\n 1) 공영주차장 : 서울 강남구 선릉로 521\n 2) 민영주차장 : 서울 강남구 테헤란로 327\n`;
                
		        // const msg = `${tmp.custName}님\n${tmp.rsvDate}\n예약이 완료되었습니다.\n- 병원 이용 안내\nhttps://save-teeth.com/reservation/guide\n\n- 예약일 변경 및 취소는 전화로 부탁드립니다.\n02-555-2854\n\n* 문진표 작성 시 5% 추가할인 이벤트 진행중입니다.\n* 이른 도착(5분 이상) 시 5% 추가할인 이벤트 진행중입니다.\n\n처음 방문하신분이나 앓고계신 질병, 약물투약 내용에 변경이 생긴 분들은 문진서 작성 부탁 드리겠습니다.\nhttps://save-teeth.com/q/${tmp.questionId}`;

                /*
                try{
                    await axios.get(`https://meplz.co.kr/sms/smsSend.php?strTelList=01040152846&strCallBack=025552854&strSubject=${title}&strData=${msg}`)
                }catch(e){
                    //console.log("ERR TMP : ", tmp)
                    //console.log("ERROR : ", e.message)
                }finally{
                    return;
                }
                */
            // }
        // }

        return '200';
    }catch(e){
        console.log("reservationDataList Func Error : ",e)
        return '';
    }
}

exports.makeid = function(len){
    let result = '';
    const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    const charactersLength = characters.length;
    let counter = 0;
    while (counter < len) {
      result += characters.charAt(Math.floor(Math.random() * charactersLength));
      counter += 1;
    }
    return result;	
}
