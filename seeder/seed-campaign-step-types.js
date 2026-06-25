const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const dotenv = require('dotenv');
const path = require('path');

// Load environment variables
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const CAMPAIGN_STEP_TYPES = [
  {
    typeName: "email",
    displayName: "Email",
    category: "Automatic Steps",
    description: "Send automatic email",
    fieldsSchema: [
      { name: "sender_id", type: "select", label: "Sender for email", required: true },
      { name: "sender_name", type: "text", label: "Sender Name", required: false },
      { name: "subject", type: "text", label: "Subject", required: true },
      { name: "body", type: "rich_text", label: "Content", required: true },
      { name: "preview_text", type: "text", label: "Preview Text", required: false, placeholder: "Enter preview text" }
    ]
  },
  {
    typeName: "whatsapp",
    displayName: "WhatsApp",
    category: "Automatic Steps",
    description: "Send WhatsApp message",
    fieldsSchema: [
      { name: "sender_id", type: "select", label: "Sender for WhatsApp", required: true },
      { name: "message", type: "textarea", label: "Message", required: true }
    ]
  },
  {
    typeName: "sms",
    displayName: "SMS",
    category: "Automatic Steps",
    description: "Send SMS",
    fieldsSchema: [
      { name: "sender_id", type: "select", label: "Sender for SMS", required: true },
      { name: "message", type: "textarea", label: "Message", required: true, maxLength: 320 }
    ]
  },
  {
    typeName: "call",
    displayName: "Call",
    category: "Manual execution",
    description: "Create a task",
    fieldsSchema: [
      { name: "task_title", type: "text", label: "Call Title", required: false, placeholder: "e.g. Call {{first_name}}" },
      { name: "task_instructions", type: "textarea", label: "Call Instructions", required: true },
      { name: "priority", type: "select", label: "Priority", options: [{ label: "Low", value: "Low" }, { label: "Medium", value: "Medium" }, { label: "High", value: "High" }], required: false },
      { name: "due_in_days", type: "number", label: "Due in days", default: 1, required: false },
      { name: "due_time", type: "time", label: "Due time", required: false },
      { name: "deal_id", type: "search_select", label: "Associate Deal", required: false, search_type: "deals" }
    ]
  },
  {
    typeName: "task",
    displayName: "Manual task",
    category: "Manual execution",
    description: "Create a task",
    fieldsSchema: [
      { name: "task_title", type: "text", label: "Task Title", required: true, placeholder: "e.g. Follow up with {{first_name}}" },
      { name: "task_instructions", type: "textarea", label: "Task Instructions", required: false },
      { name: "priority", type: "select", label: "Priority", options: [{ label: "Low", value: "Low" }, { label: "Medium", value: "Medium" }, { label: "High", value: "High" }], required: false },
      { name: "due_in_days", type: "number", label: "Due in days", default: 1, required: false },
      { name: "due_time", type: "time", label: "Due time", required: false },
      { name: "deal_id", type: "search_select", label: "Associate Deal", required: false, search_type: "deals" }
    ]
  },
  {
    typeName: "has_email",
    displayName: "Has email address",
    category: "Conditions",
    description: "Check if lead has an email address",
    fieldsSchema: []
  },
  {
    typeName: "custom_condition",
    displayName: "Custom condition",
    category: "Conditions",
    description: "Create a custom logic condition",
    fieldsSchema: [
      { name: "field", type: "select", label: "Field", required: true },
      { name: "operator", type: "select", label: "Operator", required: true },
      { name: "value", type: "text", label: "Value", required: false }
    ]
  },
  {
    typeName: "opened_email",
    displayName: "Opened email",
    category: "Conditions",
    description: "Check if lead opened a previous email",
    fieldsSchema: []
  },
  {
    typeName: "clicked_link",
    displayName: "Clicked on link in email",
    category: "Conditions",
    description: "Check if lead clicked a link in a previous email",
    fieldsSchema: []
  },
  {
    typeName: "unsubscribed",
    displayName: "Unsubscribe from email",
    category: "Conditions",
    description: "Check if lead unsubscribed",
    fieldsSchema: []
  },
  {
    typeName: "booked_meeting",
    displayName: "Booked a meeting",
    category: "Conditions",
    description: "Check if lead booked a meeting via link",
    fieldsSchema: []
  },
  {
    typeName: "has_phone",
    displayName: "Has phone number",
    category: "Conditions",
    description: "Check if lead has a phone number",
    fieldsSchema: []
  },
  {
    typeName: "call_status",
    displayName: "Call status",
    category: "Conditions",
    description: "Check outcome of a previous call",
    fieldsSchema: [
      { name: "value", type: "select", label: "Expected Call Status", options: [{ label: "Answered", value: "Answered" }, { label: "No Answer", value: "No Answer" }, { label: "Busy", value: "Busy" }, { label: "Voicemail", value: "Voicemail" }, { label: "Wrong Number", value: "Wrong Number" }], required: true }
    ]
  },
  {
    typeName: "linkedin_message",
    displayName: "LinkedIn Message",
    category: "Automatic Steps",
    description: "Send a LinkedIn message",
    fieldsSchema: [
      { name: "sender_id", type: "select", label: "LinkedIn account used to send message", required: true },
      { name: "message", type: "textarea", label: "Message", required: true }
    ]
  },
  {
    typeName: "linkedin_invitation",
    displayName: "LinkedIn Invitation",
    category: "Automatic Steps",
    description: "Send a LinkedIn connection request",
    fieldsSchema: [
      { name: "sender_id", type: "select", label: "LinkedIn account used to send an invitation", required: true },
      { name: "message", type: "textarea", label: "Message attached to the invitation", required: false }
    ]
  },
  {
    typeName: "linkedin_follow",
    displayName: "LinkedIn Follow",
    category: "Automatic Steps",
    description: "Follow a LinkedIn profile",
    fieldsSchema: [
      { name: "sender_id", type: "select", label: "LinkedIn account used to follow profile", required: true }
    ]
  },
  {
    typeName: "has_linkedin_url",
    displayName: "Has Linkedin URL",
    category: "Conditions",
    description: "Check if lead has a LinkedIn profile URL",
    fieldsSchema: []
  },
  {
    typeName: "is_first_degree",
    displayName: "Is in Linkedin network (1st)",
    category: "Conditions",
    description: "Check if lead is a 1st degree connection on LinkedIn",
    fieldsSchema: []
  },
  {
    typeName: "linkedin_accepted",
    displayName: "Accepted invite",
    category: "Conditions",
    description: "Check if lead accepted your LinkedIn invitation",
    fieldsSchema: [
      { name: "wait_days", type: "number", label: "Wait up to (days)", default: 3, required: true }
    ]
  },
  {
    typeName: "linkedin_message_opened",
    displayName: "Opened linkedin message",
    category: "Conditions",
    description: "Check if lead opened your LinkedIn message",
    fieldsSchema: [
      { name: "wait_days", type: "number", label: "Wait up to (days)", default: 2, required: true }
    ]
  },
  {
    typeName: "linkedin_profile_visit",
    displayName: "LinkedIn Profile Visit",
    category: "Automatic Steps",
    description: "Visit a LinkedIn profile automatically",
    fieldsSchema: [
      { name: "sender_id", type: "select", label: "LinkedIn account used to visit profile", required: true }
    ]
  },
  {
    typeName: "linkedin_post_reaction",
    displayName: "LinkedIn Post Reaction",
    category: "Automatic Steps",
    description: "React to a contact's most recent LinkedIn post",
    fieldsSchema: [
      { name: "sender_id", type: "select", label: "LinkedIn account used to react", required: true },
      { name: "reaction_type", type: "select", label: "Reaction Type", default: "LIKE", options: ["LIKE", "PRAISE", "APPRECIATION", "EMPATHY", "INTEREST", "ENTERTAINMENT"], required: true }
    ]
  },
  {
    typeName: "linkedin_post_comment",
    displayName: "LinkedIn Post Comment",
    category: "Automatic Steps",
    description: "Comment on a contact's most recent LinkedIn post using AI",
    fieldsSchema: [
      { name: "sender_id", type: "select", label: "LinkedIn account used to comment", required: true },
      { name: "comment_instructions", type: "textarea", label: "Comment Instructions", required: true, placeholder: "e.g. Write a 2-sentence supportive comment. Be genuine and professional." }
    ]
  },
  {
    typeName: "linkedin_endorse_skills",
    displayName: "LinkedIn Endorse Skills",
    category: "Automatic Steps",
    description: "Endorse a contact's LinkedIn skills",
    fieldsSchema: [
      { name: "sender_id", type: "select", label: "LinkedIn account used to endorse", required: true },
      { name: "skill_name", type: "text", label: "Skill Name", required: false, placeholder: "Leave blank to auto-endorse first skill" }
    ]
  },
  {
    typeName: "linkedin_withdraw_invitation",
    displayName: "LinkedIn Withdraw Invitation",
    category: "Automatic Steps",
    description: "Withdraw a pending connection request",
    fieldsSchema: [
      { name: "sender_id", type: "select", label: "LinkedIn account used to withdraw invite", required: true }
    ]
  },
  {
    typeName: "linkedin_message_replied",
    displayName: "Replied to linkedin message",
    category: "Conditions",
    description: "Check if lead replied to your LinkedIn message",
    fieldsSchema: [
      { name: "wait_days", type: "number", label: "Wait up to (days)", default: 2, required: true }
    ]
  },
  {
    typeName: "linkedin_inmail",
    displayName: "LinkedIn InMail",
    category: "Automatic Steps",
    description: "Send a premium InMail to a contact",
    fieldsSchema: [
      { name: "sender_id", type: "select", label: "LinkedIn account used to send InMail", required: true },
      { name: "subject", type: "text", label: "Subject", required: true, placeholder: "InMail Subject" },
      { name: "message", type: "textarea", label: "Message", required: true, placeholder: "e.g. Hi {first_name}, ..." }
    ]
  },
  {
    typeName: "linkedin_sales_nav_message",
    displayName: "LinkedIn Sales Nav Message",
    category: "Automatic Steps",
    description: "Send a message via LinkedIn Sales Navigator",
    fieldsSchema: [
      { name: "sender_id", type: "select", label: "LinkedIn account used to send message", required: true },
      { name: "message", type: "textarea", label: "Message", required: true, placeholder: "e.g. Hi {first_name}, ..." }
    ]
  }
];

async function run() {
  console.log('[Seed] Seeding campaign step types...');
  try {
    for (const stepType of CAMPAIGN_STEP_TYPES) {
      await prisma.campaignStepType.upsert({
        where: { typeName: stepType.typeName },
        update: {
          displayName: stepType.displayName,
          category: stepType.category,
          description: stepType.description,
          fieldsSchema: stepType.fieldsSchema,
        },
        create: {
          typeName: stepType.typeName,
          displayName: stepType.displayName,
          category: stepType.category,
          description: stepType.description,
          fieldsSchema: stepType.fieldsSchema,
        },
      });
    }
    console.log('✅ Successfully seeded campaign step types.');
  } catch (error) {
    console.error('❌ Seeding step types failed:', error);
  } finally {
    await prisma.$disconnect();
  }
}

run();
