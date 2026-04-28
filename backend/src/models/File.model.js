'use strict';

const mongoose = require('mongoose');

const fileSchema = new mongoose.Schema(
  {
    originalname: { type: String, required: true },
    filename:     { type: String, required: true, unique: true },
    mimetype:     { type: String, required: true },
    size:         { type: Number, required: true },
    path:         { type: String, required: true, select: false },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform(_doc, ret) {
        ret.id = String(ret._id);
        delete ret._id;
        delete ret.__v;
        delete ret.path;
        return ret;
      },
    },
  }
);

module.exports = mongoose.model('File', fileSchema);
