const dns = require('dns');
dns.setServers(['8.8.8.8', '8.8.4.4']);
require("dotenv").config();
const express = require("express");
const app = express();
const userModel = require("./models/user.js");
const postModel = require("./models/post");
const cookieParser = require("cookie-parser");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
app.set("view engine", "ejs");
const path = require("path");
app.use(express.json());
app.use(cookieParser());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "public")));
const multerconfig = require("./config/multerconfig");




app.get("/", (req, res) => {
  res.render("index");
});

app.get('/test' , (req,res) => {
  res.render("test");
})

app.post('/upload' ,isloggedIn, multerconfig.single('document'), async (req,res) => {
  let user = await userModel.findOne({email : req.user.email});
  user.Profilepic = req.file.filename;
  await user.save();
  console.log(req.body);
  console.log('FILE : ' , req.file);
  
  res.redirect('/profile')
})

app.get("/logout", (req, res) => {
  res.cookie("token", "").redirect("/login");
  // res.redirect('/Login')
});

app.get("/login", (req, res) => {
  res.render("login");
});

app.get("/profile", isloggedIn, async (req, res) => {
  let user = await userModel
    .findOne({ email: req.user.email })
    .populate("posts");
  console.log(req.user);
  res.render("profile", { user });
});

app.get("/like/:id", isloggedIn, async (req, res) => {
  let post = await postModel.findOne({ _id: req.params.id }).populate("user");
  console.log(req.user);
  if(post.likes.indexOf(req.user._id) === -1) {
    post.likes.push(post.user._id);
  } else {
    post.likes.splice(post.likes.indexOf(req.user._id), 1);
  }
  await post.save();
  res.redirect("/profile");
});

app.post("/post", isloggedIn, async (req, res) => {
  let user = await userModel.findOne({ email: req.user.email });
  let { content } = req.body;

  let post = await postModel.create({
    user: user._id,
    content,
  });
  user.posts.push(post._id);
  await user.save();
  res.redirect("/profile");
});

app.get("/edit/:id" , async (req , res) => {
   let post = await postModel.findOne({_id : req.params.id}).populate('user');
   res.render('edit', {post})
})

app.post("/update/:id" , async (req , res) => {
   let post = await postModel.findOneAndUpdate({_id : req.params.id} , {content : req.body.content})
   res.redirect('/profile');
})


app.post("/Register", async (req, res) => {
  let { name, username, email, password, age } = req.body;
  let user = await userModel.findOne({ email: email });
  if (user) res.status(400).send("User already Registered");

  bcrypt.genSalt(10, (err, salt) => {
    bcrypt.hash(password, salt, async (err, hash) => {
      if (err) {
        return res.status(500).send("Error while hashing the password");
      }
      let newuser = await userModel.create({
        name,
        username,
        email,
        password: hash,
        age,
      });
      let token = jwt.sign(
        { email: newuser.email, _id: newuser._id },
        "Secretkey",
      );
      res.cookie("token", token);
      return res.redirect("/profile");
    });
  });
});

app.post("/Login", async (req, res) => {
  let { email, password } = req.body;
  let user = await userModel.findOne({ email: email });
  if (!user) {
    return res.status(400).send("Something went wrong");
  }

  bcrypt.compare(password, user.password, function (err, result) {
    // if(err){ return res.status(500).send('Error while comparing the password');}
    if (result) {
      let token = jwt.sign({ email: user.email, _id: user._id }, "Secretkey");
      res.cookie("token", token);
      return res.status(200).redirect("/profile");
    } else {
      return res.redirect("/login");
    }
  });
});

// Middleware to check if user is logged in
function isloggedIn(req, res, next) {
  if (req.cookies.token == "") {
    return res.render("login");
  } else {
    let data = jwt.verify(req.cookies.token, "Secretkey");
    req.user = data;
  }
  next();
}

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
