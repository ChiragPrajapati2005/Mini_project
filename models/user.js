const mongoose = require('mongoose');

mongoose.connect('mongodb://localhost:27017/Myapp')

const userSchema = new mongoose.Schema({
    name : String,
    username : String,
    email : String,
    password : String,
    age : Number,
    Profilepic : {
      type : String,
      default : 'default.png'
    },
    posts : [{
      type : mongoose.Schema.Types.ObjectId,
      ref : 'post'
    }]

})

module.exports = mongoose.model('user' , userSchema)
