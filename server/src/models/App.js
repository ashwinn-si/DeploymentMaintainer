import mongoose from 'mongoose';

const stepSchema = new mongoose.Schema(
  {
    type: { type: String, required: true },
    enabled: { type: Boolean, default: true },
    config: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { _id: false },
);

const healthSchema = new mongoose.Schema(
  {
    ok: { type: Boolean, default: false },
    statusCode: { type: Number, default: null },
    latencyMs: { type: Number, default: null },
    checkedAt: { type: Date, default: null },
  },
  { _id: false },
);

const appSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    // 'github' = cloned from repoFullName; 'paste' = files pasted or uploaded in the dashboard (see SiteVersion), no repo.
    // Documents created before this field existed have none, so readers use `app.source ?? 'github'`.
    source: { type: String, enum: ['github', 'paste'], default: 'github' },
    repoFullName: {
      type: String,
      default: null,
      required: [function repoRequired() { return this.source !== 'paste'; }, 'repoFullName is required for GitHub apps'],
    },
    branch: { type: String, required: true },
    kind: { type: String, enum: ['node', 'static'], default: 'node' },
    // Static apps are served straight by Nginx and have no process, so no port.
    port: {
      type: Number,
      default: null,
      required: [function portRequired() { return this.kind !== 'static'; }, 'port is required for node apps'],
    },
    nodeVersion: { type: String, required: true },
    // AES-256-GCM blob from services/crypto.js, or null before the first save.
    envEncrypted: { type: mongoose.Schema.Types.Mixed, default: null },
    steps: { type: [stepSchema], default: [] },
    status: {
      type: String,
      enum: ['not_deployed', 'deploying', 'online', 'stopped', 'failed'],
      default: 'not_deployed',
    },
    health: { type: healthSchema, default: () => ({}) },
    currentCommitSha: { type: String, default: null },
    lastDeployedAt: { type: Date, default: null },
    // Sub-folder of the repo this app lives in (monorepos); stored without leading/trailing slash, '' = repo root.
    // Documents created before this field existed have none, so readers use `app.rootDir ?? ''`.
    rootDir: { type: String, default: '' },
    // Build/test in a separate folder and swap it in only on success; off = deploy in place.
    stagedDeploys: { type: Boolean, default: true },
    // Atomically incremented (findOneAndUpdate $inc) to hand out per-app deployment numbers.
    deploySeq: { type: Number, default: 0 },
  },
  { timestamps: true },
);

export default mongoose.models.App || mongoose.model('App', appSchema);
