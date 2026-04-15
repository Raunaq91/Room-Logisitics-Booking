const User = require("../models/User");
const { checkPermission } = require("../services/permissionService");

async function attachUser(req, res, next) {
  try {
    const userId = req.header("x-user-id");
    const userEmail = req.header("x-user-email");

    let user;
    if (userId) {
      user = await User.findById(userId);
    } else if (userEmail) {
      user = await User.findOne({ email: userEmail });
    }

    

    req.user = user;
    next();
  } catch (error) {
    console.error("attachUser failed", error);
    res.status(500).json({ error: "Could not resolve user" });
  }
}

function permit(resource, requiredAccess = "READ") {
  return async (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: "Authentication required" });
    }

    const role = req.user.role;
    const allowed = await checkPermission(role, resource, requiredAccess);
    if (!allowed) {
      return res.status(403).json({ error: `Permission denied (${role} cannot ${requiredAccess.toLowerCase()} ${resource})` });
    }

    next();
  };
}

module.exports = { attachUser, permit };
