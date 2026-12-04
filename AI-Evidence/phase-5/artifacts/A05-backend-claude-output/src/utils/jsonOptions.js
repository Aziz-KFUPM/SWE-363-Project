// Shared toJSON settings: expose "id" instead of "_id" and hide "__v"
export default {
  virtuals: true,
  versionKey: false,
  transform: (doc, ret) => {
    delete ret._id;
    return ret;
  },
};
