// socket.js
const socketIO = require('socket.io');

function initSocket(server) {
    const io = socketIO(server, {
        cors: {
            origin: "*", // 내부망이면 제한 없어도 OK
            methods: ["GET", "POST"]
        }
    });

    io.on('connection', (socket) => {
        console.log(`✅ 웹소켓 연결됨: ${socket.id}`);

        socket.on('cust_call', (param) => {
            //환자 호출 요청
            console.log(`${param.room}번 방에서 ${param.name}환자를 호출했습니다.`)

            //스탠바이 미 발송
            console.log("대기실에 대기중인 환자를 호출 했습니다.")
            socket.emit('stand_by_me_call', param);
        });

        socket.on('stand_by_me_rtn', (param) => {
            //스탠바이미에서 환자호출을 완료했습니다.

            //사용자 화면으로 요청
            // const returnMsg = "호출했습니다.";
            // socket.emit('cust_call_rtn', returnMsg);
        })

        socket.on('disconnect', () => {
            console.log(`❌ 연결 해제: ${socket.id}`);
        });
    });
}

module.exports = { initSocket };