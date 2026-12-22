import mongoose from 'mongoose';

const siteFileSchema = new mongoose.Schema(
  {
    // Relative to the site's folder, e.g. "images/logo.png".
    path: { type: String, required: true },
    content: { type: String, default: '' },
    encoding: { type: String, enum: ['utf8', 'base64'], default: 'utf8' },
  },
  { _id: false },
);

// One saved version of a pasted or uploaded site (App.source 'paste'). `sha` is a hash of the content and plays the
// part a git commit plays for GitHub apps: deployments record it and a rollback looks the files up by it.
const siteVersionSchema = new mongoose.Schema(
  {
    appId: { type: mongoose.Schema.Types.ObjectId, ref: 'App', required: true },
    sha: { type: String, required: true },
    files: { type: [siteFileSchema], default: [] },
    // Saving content identical to an older version bumps this instead of storing it twice; the newest is what deploys.
    savedAt: { type: Date, required: true },
  },
);

siteVersionSchema.index({ appId: 1, sha: 1 }, { unique: true });
siteVersionSchema.index({ appId: 1, savedAt: -1 });

export default mongoose.models.SiteVersion || mongoose.model('SiteVersion', siteVersionSchema);
