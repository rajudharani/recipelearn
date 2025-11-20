import mongoose, { Schema, models } from "mongoose";

const recipeSchema = new Schema({
  title: String,
  description: String,
  image: String,
  type: String,
  youtubeId: String,
  steps: [
    {
      step: Number,
      title: String,
      desc: String,
      img: String,
    },
  ],
});

const Recipe = models.Recipe || mongoose.model("Recipe", recipeSchema);
export default Recipe;
