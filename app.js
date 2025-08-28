const express = require("express");
const app = express();
const mongoose = require("mongoose");
const Listing = require("../MajorProject/models/listing");
const User = require("../MajorProject/models/user");
const path = require("path");
const MONGO_URL = "mongodb://localhost:27017/wanderlust";
const methodOverride = require("method-override");
const ejsMate = require("ejs-mate");
main()
  .then(() => {
    console.log("Connected to DB");
  })
  .catch(() => {
    console.log(err);
  });

async function main() {
  await mongoose.connect(MONGO_URL);
}

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));
app.use(express.urlencoded({ extended: true }));
app.use(methodOverride("_method"));
app.engine("ejs", ejsMate);
app.use(express.static(path.join(__dirname, "/public")));

app.get("/", (req, res) => {
  res.render("listings/login.ejs");
});
app.get("/signup", (req, res) => {
  res.render("listings/signup.ejs");
});

app.post("/signup", async (req, res) => {
  const { username, password } = req.body;
  try {
    // Check if user already exists
    const existingUser = await User.findOne({ username });
    if (existingUser) {
      return res.status(400).send("Username already exists.");
    }

    // Create a new user and save to database
    const newUser = new User({ username, password });
    await newUser.save();
    res.redirect("/"); // Redirect to login page after signup
  } catch (err) {
    console.error("Error during signup:", err);
    res.status(500).send("Error signing up. Please try again.");
  }
});

app.post("/login", async (req, res) => {
  const { username, password } = req.body;
  try {
    const user = await User.findOne({ username });
    if (user) {
      // Compare the plain-text passwords directly
      if (password === user.password) {
        res.redirect("/listings"); // Redirect to listings page on successful login
      } else {
        res.status(401).send("Invalid username or password.");
      }
    } else {
      res.status(401).send("Invalid username or password.");
    }
  } catch (err) {
    console.error("Error during login:", err);
    res.status(500).send("Error logging in. Please try again.");
  }
});

// _________________index Route
app.get("/listings", async (req, res) => {
  try {
    const allListings = await Listing.find({});
    res.render("listings/index", { allListings }); // Note: Remove "/views/" prefix here
  } catch (err) {
    next(err);
  }
});

// ------- New Route------------
app.get("/listings/new", (req, res) => {
  res.render("listings/new.ejs");
});

//-----------------------Show route
app.get("/listings/:id", async (req, res) => {
  let { id } = req.params;
  const listing = await Listing.findById(id);
  res.render("listings/show.ejs", { listing });
});
// ------------ADDing NEW
app.post("/listings", async (req, res) => {
  // Destructure the fields from req.body
  const { title, description, image, price, country, location } = req.body;
  // Create the listing object with proper structure for the image field
  const newListing = new Listing({
    title,
    description,
    image: {
      url: image, // Set the image URL correctly
      filename: "listingimage", // You can customize or dynamically set this if needed
    },
    price,
    country,
    location,
  });
  try {
    // Save the new listing to the database
    await newListing.save();
    res.redirect("/listings");
  } catch (err) {
    // Handle any errors that occur during saving
    console.error("Error saving the listing:", err);
    res.status(500).send("Failed to save the listing. Please try again.");
  }
});

//  Edit Route

app.get("/listings/:id/edit", async (req, res) => {
  let { id } = req.params;
  const listing = await Listing.findById(id);
  res.render("listings/edit.ejs", { listing });
});

//  ----------Updated Route
// app.put("/listings/:id", async (req, res) => {
//   let { id } = req.params;
//   try {
//     await Listing.findByIdAndUpdate(id, req.body, { new: true });
//     res.redirect(`/listings/${id}`);
//   } catch (err) {
//     console.error(err);
//     res.status(500).send("Server Error");
//   }
// });

// app.put("/listings/:id", async (req, res) => {
//   let { id } = req.params;
//   const { title, description, image, price, country, location } = req.body;

//   try {
//     // Find the existing listing
//     const existingListing = await Listing.findById(id);

//     // Update fields, preserving the existing image if not provided
//     const updatedListing = {
//       title: title || existingListing.title,
//       description: description || existingListing.description,
//       image: image
//         ? {
//             url: image.url || existingListing.image.url,
//             filename: image.filename || existingListing.image.filename,
//           }
//         : existingListing.image,
//       price: price || existingListing.price,
//       country: country || existingListing.country,
//       location: location || existingListing.location,
//     };

//     // Save the updated listing
//     await Listing.findByIdAndUpdate(id, updatedListing, { new: true });
//     res.redirect(`/listings/${id}`);
//   } catch (err) {
//     console.error(err);
//     res.status(500).send("Server Error");
//   }
// });

app.put("/listings/:id", async (req, res) => {
  let { id } = req.params;
  const { title, description, image, price, country, location } = req.body;

  try {
    const updatedListing = await Listing.findByIdAndUpdate(
      id,
      {
        title,
        description,
        image: {
          url: image.trim() === "" ? undefined : image, // Set to undefined if empty to avoid default
          filename: "listingimage", // Handle filename as needed
        },
        price,
        country,
        location,
      },
      { new: true }
    );

    if (!updatedListing) {
      return res.status(404).send("Listing not found.");
    }

    res.redirect(`/listings/${id}`);
  } catch (err) {
    console.error(err);
    res.status(500).send("Server Error");
  }
});

// -----------DELETE ROUTE
app.delete("/listings/:id", async (req, res) => {
  let { id } = req.params;
  let deleteListing = await Listing.findByIdAndDelete(id);
  console.log(deleteListing);
  res.redirect("/listings");
});

// Centralized Error Handling Middleware
app.use((err, req, res, next) => {
  console.error(err); // Log the error details for debugging
  res.status(err.status || 500).send("Something went wrong!!!");
});

app.listen(8080, () => {
  console.log("server is running to port 8080");
});
