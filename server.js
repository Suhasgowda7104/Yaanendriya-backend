const express = require('express');
const cookieParser = require('cookie-parser');
const logger = require('morgan');
const bodyParser = require('body-parser');
const path = require('path');
const models = require(path.resolve('server/models'));
const dotenv = require('dotenv');

dotenv.config();

const app = express();

// Import routes
const Account = require('./server/routes/Account');
const product = require('./server/routes/product');
const technicalresource = require('./server/routes/technicalresource');
const supportpartner = require('./server/routes/supportpartner');
const cart = require('./server/routes/cart');
const checkout = require('./server/routes/checkout');
const order = require('./server/routes/order');
const admin = require('./server/routes/Admin');
const profile = require('./server/routes/profile');
const cors = require('cors');
const manufacturer = require('./server/routes/manufacturer');
const wishlist = require('./server/routes/wishlist');
const Address= require('./server/routes/address');
const settings = require('./server/routes/settings');
const contact = require('./server/routes/contact');
const corsOptions = {
    origin: '*',
    optionsSuccessStatus: 200
};
app.use(cors(corsOptions));

app.use(logger('dev'));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));
app.use(cookieParser());

app.use(function (req, res, next) {
    res.header("Access-Control-Allow-Headers", "Origin, X-Requested-With, Content-Type, Accept");
    res.setHeader(
        'Content-Security-Policy',
        "default-src 'self'; font-src 'self'; img-src 'self'; script-src 'self'; style-src 'self'; frame-src 'self'"
    );
    next();
});

app.use(bodyParser.json({ limit: '50mb' }));
app.use(bodyParser.urlencoded({ limit: '50mb', extended: true }));

// Serve static files
app.use('/uploads', express.static(path.join(__dirname, 'server/uploads')));

// ✅ Use Account Routes (Handles /Account/Registration)
app.use('/v1/account', Account);
app.use('/v1/product', product);
app.use('/v1/supportpartner', supportpartner);
app.use('/v1/cart', cart);
app.use('/v1/checkout', checkout);
app.use('/v1/order', order);
app.use('/v1/admin', admin);
app.use('/v1/profile', profile);
app.use('/v1/technicalresource', technicalresource);
app.use('/v1/manufacturers', manufacturer);
app.use('/v1/wishlist', wishlist);
app.use('/v1/address', Address);
app.use('/v1/settings', settings);
app.use('/v1/contact', contact);
app.use(function (req, res, next) {
    const err = new Error('Not Found');
    err.status = 404;
    next(err);
});

// Error handler
app.use(function (err, req, res, next) {
    console.log(err);
    res.locals.message = err.message;
    res.locals.error = req.app.get('env') === 'local' ? err : {};
    res.status(err.status || 500);
    res.json({
        message: err.message,
        error: err
    });
});

// Sync database models and start the server
 models.sequelize.sync({ alter: true }).then(function () {
    app.listen(process.env.port || 3000, function () {
        process.env.TZ = 'UTC';
        console.log(process.env.TZ);
        console.log(new Date());
        console.log(`Yaanendriya connected to port: ${process.env.port ? process.env.port : '3000'}!`);
    });
 });

module.exports = app;
