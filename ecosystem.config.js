module.exports = {
    apps: [{
        name        : 'MINISH_PROXY'   ,
        script      : "./www.js"         ,

        listen_timeout: 50000,
        kill_timeout: 5000,
        max_memory_restart: '500M',
        exec_mode: 'cluster',
        watch_options: {
            "followSymlinks": false
        }
    }]
}