import session from "express-session";
import express from "express";
import passport from "passport";
import cors from "cors";
import dotenv from "dotenv";
import dbConnect from "./config/dbConnect.js";
import router from "./routes/auth.routes.js";
import "./config/passportConfig.js"

dotenv.config();
const app = express();

// middlewares req
const corsOption = {
    origin: ["http://localhost:3001"],
    credentials: true,
};
app.use(cors(corsOption));
app.use(session({
    secret: "My Session Secret",
    resave: false,
    cookie: {
        maxAge: 60000 * 60,
    }
}))
app.use(express.json({limit: '100mb'}));
app.use(express.urlencoded({limit: '100md', extended: true}));

// passport setup
app.use(passport.initialize());
app.use(passport.session());

// db connect 
dbConnect();

// routes 
app.use('/api/auth', router)


app.listen(3000,function() {
    console.log("Server runing at the port 3000");
});

