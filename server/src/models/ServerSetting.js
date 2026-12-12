import mongoose from 'mongoose';

// Single document (key 'server') holding settings that apply to the whole agent, editable from the dashboard.
const serverSettingSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true },
    // 'sequential' builds one deployment at a time and queues the rest; 'parallel' builds apps at the same time.
    deployQueueMode: { type: String, enum: ['sequential', 'parallel'], default: 'sequential' },
  },
  { timestamps: true },
);

export default mongoose.models.ServerSetting || mongoose.model('ServerSetting', serverSettingSchema);
