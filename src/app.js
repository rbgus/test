const express = require('express');
const { createProxyMiddleware } = require('http-proxy-middleware');
const logger = require("morgan");
const { apiScheduler } = require("./utils/schedule.js")
const path = require('path');

require('dotenv').config();

apiScheduler()

const app = express();

app.use(express.static(path.join(__dirname, '..', 'public')));
app.use(logger('dev'));
app.use(express.json({ extended: true }));

const apiRouter = require('./routes/api');
app.use('/api', apiRouter);

module.exports = app;