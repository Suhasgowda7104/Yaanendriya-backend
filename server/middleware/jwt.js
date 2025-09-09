const jwt = require("jsonwebtoken");

exports.checkJwt = (req, res, next) => {
    //Get the jwt token from the head
    const token = req.headers["authorization"];
    //console.log(token);
    let jwtPayload;
    //Try to validate the token and get data
    try {
        if (token) {
            jwtPayload = jwt.verify(token.substring(7), process.env.JWT_KEY);
            res.locals.jwtPayload = jwtPayload;
            
            // Add user info to the request object
            req.user = jwtPayload;
            
            next();
        } else {
            res.status(401).send({ message: 'Token Required' });
            return;
        }
    } catch (error) {
        console.log(error);
        //If token is not valid, respond with 401 (unauthorized)
        res.status(401).send({ message: 'Invalid token' });
        return;
    }
};

exports.checkAdminJWT = (req, res, next) => {
    const token = req.headers["authorization"];
    let jwtPayload;
    try {
        if (token) {
            jwtPayload = jwt.verify(token.substring(7), process.env.JWT_KEY);
            if (jwtPayload && jwtPayload.role && jwtPayload.role === 'Admin') {
                res.locals.jwtPayload = jwtPayload;
                
                // Add user info to the request object
                req.user = jwtPayload;
                
                next();
            } else if (jwtPayload && jwtPayload.role && jwtPayload.role === 'seller') {
                res.locals.jwtPayload = jwtPayload;
                
                // Add user info to the request object
                req.user = jwtPayload;
                
                next();
            }else {
                res.status(401).send({ message: 'Invalid token' });
                return;
            }
        } else {
            res.status(401).send({ message: 'Token Required' });
            return;
        }
    } catch (error) {
        console.log(error);
        //If token is not valid, respond with 401 (unauthorized)
        res.status(401).send({ message: 'Invalid token' });
        return;
    }
};
