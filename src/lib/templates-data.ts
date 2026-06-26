import { SeqStep } from "@/app/[locale]/(app)/outreach/campaigns/new/components/sequence-step/node-types";

export interface CampaignTemplate {
  id: string;
  name: string;
  channels: string[];
  desc: string;
  category: "all" | "generate" | "recruit" | "connect" | "engage";
  steps: SeqStep[];
}

export const CAMPAIGN_TEMPLATES: CampaignTemplate[] = [
  {
    id: "lite-prospecting",
    name: "Lean Prospecting",
    channels: ["LinkedIn"],
    desc: "A minimal-step LinkedIn sequence focused on lead generation at scale - send a connection request and follow up with messages only. Perfect for large lead lists where you want to reach more prospects fast without extra engagement actions.",
    category: "generate",
    steps: [
      { id: "lite_s1", kind: "linkedin_invitation", label: "Send Connection Invite", branch: "main", parent_step_id: null, delayDays: 0, config_data: { message: "Hi {{firstName}}, looking forward to connecting!", include_note: true } },
      { id: "lite_c1", kind: "condition", conditionType: "linkedin_accepted", label: "Is Invitation Accepted?", branch: "main", parent_step_id: "lite_s1", delayDays: 0, config_data: { wait_days: 30 } },
      // Branch B: If Connection Request is ACCEPTED (Condition: Wait 1 hour after acceptance)
      { id: "lite_yes1", kind: "linkedin_message", label: "Introduction Message", branch: "yes", parent_step_id: "lite_c1", delayDays: 1, delayUnit: "hours", config_data: { message: "Hi {{firstName}}, thanks for connecting!" } },
      // Step 1: Send Message -> Wait 3 days
      { id: "lite_yes2", kind: "linkedin_message", label: "Initial Follow-up", branch: "main", parent_step_id: "lite_yes1", delayDays: 3, config_data: { message: "Just wanted to follow up on..." } },
      // Step 2: Send Message -> Wait 4 days
      { id: "lite_yes3", kind: "linkedin_message", label: "Value Proposition", branch: "main", parent_step_id: "lite_yes2", delayDays: 4, config_data: { message: "Quick question about..." } },
      // Step 3: Send Message -> No delay
      { id: "lite_yes4", kind: "linkedin_message", label: "Closing Message", branch: "main", parent_step_id: "lite_yes3", delayDays: 0, config_data: { message: "Any thoughts on this?" } },
      // Branch A: If Connection Request is STILL NOT ACCEPTED (Wait 30 days -> Withdraw)
      { id: "lite_no1", kind: "linkedin_withdraw_invitation", label: "Cancel Pending Invite", branch: "no", parent_step_id: "lite_c1", delayDays: 30, config_data: {} }
    ]
  },
  {
    id: "balanced-outreach",
    name: "Balanced Multi-Touch",
    channels: ["LinkedIn", "Email"],
    desc: "A well-rounded LinkedIn + Email sequence designed to balance personalization with scalability. Combine a few engagement actions with LinkedIn and Email follow-ups to increase visibility and response rates. Ideal for reaching prospects through multiple touchpoints without overwhelming them, while keeping your outreach structured and consistent.",
    category: "generate",
    steps: [
      { id: "bal_s1", kind: "linkedin_follow", label: "Follow Prospect", branch: "main", parent_step_id: null, delayDays: 0, config_data: {} },
      { id: "bal_s2", kind: "linkedin_invitation", label: "Send Connection Request", branch: "main", parent_step_id: "bal_s1", delayDays: 3, config_data: { message: "Hi {{firstName}}, looking forward to connecting!", include_note: true } },
      { id: "bal_c1", kind: "condition", conditionType: "linkedin_accepted", label: "Is Connection Accepted?", branch: "main", parent_step_id: "bal_s2", delayDays: 0, config_data: { wait_days: 9 } },
      // Branch B: If Connection Request is ACCEPTED (Condition: Wait 1 hour after acceptance)
      { id: "bal_yes1", kind: "linkedin_message", label: "Welcome Greeting", branch: "yes", parent_step_id: "bal_c1", delayDays: 1, delayUnit: "hours", config_data: { message: "Hi {{firstName}}, thanks for connecting!" } },
      // Step 1: Send Message -> Wait 3 days
      { id: "bal_yes2", kind: "linkedin_message", label: "First Chat Follow-up", branch: "main", parent_step_id: "bal_yes1", delayDays: 3, config_data: { message: "Just wanted to follow up..." } },
      // Step 2: Send Message -> Wait 2 days
      { id: "bal_yes3", kind: "linkedin_message", label: "Value Share", branch: "main", parent_step_id: "bal_yes2", delayDays: 2, config_data: { message: "I wanted to share..." } },
      // Step 3: Endorse Skills -> Wait 3 days
      { id: "bal_yes4", kind: "linkedin_endorse_skills", label: "Endorse End-User Skills", branch: "main", parent_step_id: "bal_yes3", delayDays: 3, config_data: { skill_name: "" } },
      // Step 4: Send Message -> Wait 4 days
      { id: "bal_yes5", kind: "linkedin_message", label: "Inquire Collaboration", branch: "main", parent_step_id: "bal_yes4", delayDays: 4, config_data: { message: "Are you open to..." } },
      // Step 5: Send Message -> No delay
      { id: "bal_yes6", kind: "linkedin_message", label: "Final Conversation Close", branch: "main", parent_step_id: "bal_yes5", delayDays: 0, config_data: { message: "Any updates?" } },
      // Branch A: If Connection Request is STILL NOT ACCEPTED
      // Step 1: Wait 3 days -> View Profile
      { id: "bal_no1", kind: "linkedin_profile_visit", label: "Inspect Profile", branch: "no", parent_step_id: "bal_c1", delayDays: 3, config_data: {} },
      // Step 2: Wait 3 days -> Like Post
      { id: "bal_no2", kind: "linkedin_post_reaction", label: "React to Recent Post", branch: "main", parent_step_id: "bal_no1", delayDays: 3, config_data: { reaction_type: "LIKE" } },
      // Step 3: Wait 3 days -> Find Email
      { id: "bal_c2", kind: "condition", conditionType: "has_email", label: "Verify Professional Email", branch: "main", parent_step_id: "bal_no2", delayDays: 3, config_data: {} },
      // Sub-Branch A1 (If Email NOT Available - No)
      { id: "bal_no_email1", kind: "linkedin_profile_visit", label: "Re-examine Profile", branch: "no", parent_step_id: "bal_c2", delayDays: 0, config_data: {} },
      { id: "bal_no_email2", kind: "linkedin_withdraw_invitation", label: "Retract Unaccepted Invite", branch: "main", parent_step_id: "bal_no_email1", delayDays: 20, config_data: {} },
      // Sub-Branch A2 (If Email Available - Yes)
      { id: "bal_email1", kind: "email", label: "Initial Email Pitch", branch: "yes", parent_step_id: "bal_c2", delayDays: 0, config_data: { subject: "Connecting on LinkedIn", body: "<p>Hi {{firstName}}...</p>" } },
      { id: "bal_email2", kind: "email", label: "First Email Follow-up", branch: "main", parent_step_id: "bal_email1", delayDays: 3, config_data: { subject: "Following up", body: "<p>Hi {{firstName}}...</p>" } },
      { id: "bal_email3", kind: "email", label: "Final Email Outreach", branch: "main", parent_step_id: "bal_email2", delayDays: 2, config_data: { subject: "Final touch", body: "<p>Hi {{firstName}}...</p>" } }
    ]
  },
  {
    id: "intensive-targeting",
    name: "Diversified Outreach Strategy",
    channels: ["LinkedIn", "Email"],
    desc: "A multi-channel, high-touch sequence designed for maximum visibility and conversion. Leverage LinkedIn and Email with multiple follow-ups, strategic engagement actions, and a second connection attempt to stay top of mind. Perfect for targeting high-value prospects where persistence and diversified touchpoints can make the difference.",
    category: "generate",
    steps: [
      { id: "int_s1", kind: "linkedin_invitation", label: "Send Connection Request", branch: "main", parent_step_id: null, delayDays: 0, config_data: { message: "Hi {{firstName}}, love your posts. Let's connect!", include_note: true } },
      { id: "int_c1", kind: "condition", conditionType: "linkedin_accepted", label: "Is Connection Accepted?", branch: "main", parent_step_id: "int_s1", delayDays: 0, config_data: { wait_days: 14 } },
      
      // Branch B: If Connection Request is ACCEPTED (First Attempt)
      { id: "int_yes1", kind: "linkedin_message", label: "Welcome Greeting", branch: "yes", parent_step_id: "int_c1", delayDays: 1, delayUnit: "hours", config_data: { message: "Hi {{firstName}}, thanks for connecting!" } },
      // Step 1: Send Message -> Wait 2 days
      { id: "int_yes2", kind: "linkedin_message", label: "First Chat Follow-up", branch: "main", parent_step_id: "int_yes1", delayDays: 2, config_data: { message: "Just wanted to follow up..." } },
      // Step 2: Send Message -> Wait 5 days
      { id: "int_yes3", kind: "linkedin_message", label: "Value Share", branch: "main", parent_step_id: "int_yes2", delayDays: 5, config_data: { message: "I wanted to share..." } },
      // Step 3: Check if viewed message
      { id: "int_c4", kind: "condition", conditionType: "linkedin_message_opened", label: "Was Message Read?", branch: "main", parent_step_id: "int_yes3", delayDays: 0, config_data: { wait_days: 1 } },
      // Sub-Branch B1 (If Viewed - Yes)
      { id: "int_read_yes", kind: "linkedin_message", label: "Short Response", branch: "yes", parent_step_id: "int_c4", delayDays: 0, config_data: { message: "Great! Let me know when you have time." } },
      // Sub-Branch B2 (If NOT Viewed - No)
      { id: "int_read_no", kind: "linkedin_message", label: "Friendly Bump", branch: "no", parent_step_id: "int_c4", delayDays: 1, config_data: { message: "Bumping this." } },

      // Branch A: If Connection Request is STILL NOT ACCEPTED
      // Step 1: Wait 14 days -> View Profile
      { id: "int_no1", kind: "linkedin_profile_visit", label: "Inspect Profile", branch: "no", parent_step_id: "int_c1", delayDays: 14, config_data: {} },
      // Step 2: Wait 18 days -> Withdraw Invite
      { id: "int_no2", kind: "linkedin_withdraw_invitation", label: "Retract Unaccepted Invite", branch: "main", parent_step_id: "int_no1", delayDays: 18, config_data: {} },
      // Step 3: Wait 5 days -> Follow
      { id: "int_no3", kind: "linkedin_follow", label: "Follow Prospect", branch: "main", parent_step_id: "int_no2", delayDays: 5, config_data: {} },
      // Step 4: Wait 15 days -> View Profile
      { id: "int_no4", kind: "linkedin_profile_visit", label: "Re-examine Profile", branch: "main", parent_step_id: "int_no3", delayDays: 15, config_data: {} },
      // Step 5: Wait 1 day -> Send Invite (Second Attempt)
      { id: "int_no5", kind: "linkedin_invitation", label: "Send Second Connection Request", branch: "main", parent_step_id: "int_no4", delayDays: 1, config_data: { message: "Hi {{firstName}}, resending connection request.", include_note: true } },
      { id: "int_c2", kind: "condition", conditionType: "linkedin_accepted", label: "Is Second Invitation Accepted?", branch: "main", parent_step_id: "int_no5", delayDays: 0, config_data: { wait_days: 15 } },

      // Sub-Branch A2 (If Second Invite is Accepted - Yes branch of int_c2)
      // Wait 1 hour after acceptance -> Send Message
      { id: "int_sec_yes1", kind: "linkedin_message", label: "Second Welcome Greeting", branch: "yes", parent_step_id: "int_c2", delayDays: 1, delayUnit: "hours", config_data: { message: "Hi {{firstName}}, glad we connected now!" } },
      // Wait 2 days -> Send Message
      { id: "int_sec_yes2", kind: "linkedin_message", label: "Second Chat Follow-up", branch: "main", parent_step_id: "int_sec_yes1", delayDays: 2, config_data: { message: "Quick check regarding..." } },
      // Wait 4 days -> Send Message -> No delay
      { id: "int_sec_yes3", kind: "linkedin_message", label: "Second Closing Message", branch: "main", parent_step_id: "int_sec_yes2", delayDays: 4, config_data: { message: "Hope to hear from you." } },

      // Sub-Branch A1 (If Second Invite is STILL NOT Accepted - No branch of int_c2)
      // Wait 15 days -> View Profile
      { id: "int_sec_no1", kind: "linkedin_profile_visit", label: "Inspect Profile Again", branch: "no", parent_step_id: "int_c2", delayDays: 15, config_data: {} },
      // Wait 10 days -> Find Email
      { id: "int_c3", kind: "condition", conditionType: "has_email", label: "Verify Professional Email", branch: "main", parent_step_id: "int_sec_no1", delayDays: 10, config_data: {} },
      // If Email NOT Available (No)
      { id: "int_no_email1", kind: "linkedin_post_reaction", label: "React to Recent Post", branch: "no", parent_step_id: "int_c3", delayDays: 10, config_data: { reaction_type: "LIKE" } },
      // If Email Available (Yes)
      { id: "int_email1", kind: "email", label: "Initial Email Pitch", branch: "yes", parent_step_id: "int_c3", delayDays: 0, config_data: { subject: "Connecting on LinkedIn", body: "<p>Hi {{firstName}}...</p>" } },
      { id: "int_email2", kind: "email", label: "First Email Follow-up", branch: "main", parent_step_id: "int_email1", delayDays: 7, config_data: { subject: "Following up", body: "<p>Hi {{firstName}}...</p>" } },
      { id: "int_email3", kind: "email", label: "Final Email Outreach", branch: "main", parent_step_id: "int_email2", delayDays: 14, config_data: { subject: "Final touch", body: "<p>Hi {{firstName}}...</p>" } }
    ]
  },
  {
    id: "c-suite-path",
    name: "Executive Outreach Path",
    channels: ["LinkedIn"],
    desc: "A tailored LinkedIn sequence designed for senior decision-makers, with extended delays between follow-ups and more engagement actions to nurture familiarity and trust over time. Ideal for connecting with C-level prospects through a respectful, well-paced outreach strategy.",
    category: "connect",
    steps: [
      { id: "csuite_s1", kind: "linkedin_follow", label: "Follow Prospect", branch: "main", parent_step_id: null, delayDays: 0, config_data: {} },
      { id: "csuite_s2", kind: "linkedin_invitation", label: "Send Connection Request", branch: "main", parent_step_id: "csuite_s1", delayDays: 3, config_data: { message: "Hi {{firstName}}, love your insights. Let's connect!", include_note: true } },
      { id: "csuite_c1", kind: "condition", conditionType: "linkedin_accepted", label: "Is Connection Accepted?", branch: "main", parent_step_id: "csuite_s2", delayDays: 0, config_data: { wait_days: 5 } },
      
      // Branch B: If Connection Request is ACCEPTED
      { id: "csuite_yes1", kind: "linkedin_message", label: "Executive Intro Message", branch: "yes", parent_step_id: "csuite_c1", delayDays: 1, delayUnit: "hours", config_data: { message: "Hi {{firstName}}, thanks for connecting." } },
      // Step 2: Endorse Skills -> Wait 6 days
      { id: "csuite_yes2", kind: "linkedin_endorse_skills", label: "Endorse Professional Skills", branch: "main", parent_step_id: "csuite_yes1", delayDays: 5, config_data: { skill_name: "" } },
      // Step 3: Send Message -> Wait 7 days
      { id: "csuite_yes3", kind: "linkedin_message", label: "Executive Follow-up", branch: "main", parent_step_id: "csuite_yes2", delayDays: 6, config_data: { message: "Just following up on..." } },
      // Step 4: Like Post -> Wait 7 days
      { id: "csuite_yes4", kind: "linkedin_post_reaction", label: "React to Executive Post", branch: "main", parent_step_id: "csuite_yes3", delayDays: 7, config_data: { reaction_type: "LIKE" } },
      // Step 5: Send Message -> Wait 10 days
      { id: "csuite_yes5", kind: "linkedin_message", label: "Collaboration Inquiry", branch: "main", parent_step_id: "csuite_yes4", delayDays: 7, config_data: { message: "Would love to connect regarding..." } },
      // Step 6: Like Post -> Wait 3 days
      { id: "csuite_yes6", kind: "linkedin_post_reaction", label: "React to Executive Insights", branch: "main", parent_step_id: "csuite_yes5", delayDays: 10, config_data: { reaction_type: "LIKE" } },
      // Step 7: Send Message -> No delay
      { id: "csuite_yes7", kind: "linkedin_message", label: "Final Check-in Touch", branch: "main", parent_step_id: "csuite_yes6", delayDays: 3, config_data: { message: "Any thoughts on..." } },

      // Branch A: If Connection Request is STILL NOT ACCEPTED
      // Step 1: Wait 5 days -> Like Post
      { id: "csuite_no1", kind: "linkedin_post_reaction", label: "React to Recent Post", branch: "no", parent_step_id: "csuite_c1", delayDays: 5, config_data: { reaction_type: "LIKE" } },
      // Step 2: Wait 10 days -> View Profile
      { id: "csuite_no2", kind: "linkedin_profile_visit", label: "Inspect Profile", branch: "main", parent_step_id: "csuite_no1", delayDays: 10, config_data: {} },
      // Step 3: Wait 7 days -> Like Post
      { id: "csuite_no3", kind: "linkedin_post_reaction", label: "Interact with Post", branch: "main", parent_step_id: "csuite_no2", delayDays: 7, config_data: { reaction_type: "LIKE" } },
      // Step 4: Wait 7 days -> Withdraw requests if not accepted yet
      { id: "csuite_no4", kind: "linkedin_withdraw_invitation", label: "Retract Unaccepted Invite", branch: "main", parent_step_id: "csuite_no3", delayDays: 7, config_data: {} }
    ]
  },
  {
    id: "attention-builder",
    name: "Organic Engagement Flow",
    channels: ["LinkedIn"],
    desc: "A low-touch LinkedIn sequence focused purely on engagement actions like profile visits, likes, and follows over an extended period. Designed to warm up prospects, get noticed organically, and preserve your connection quotas - all while regularly checking for new connections to adapt your outreach strategy.",
    category: "connect",
    steps: [
      { id: "att_s1", kind: "linkedin_profile_visit", label: "View Profile", branch: "main", parent_step_id: null, delayDays: 0, config_data: {} },
      { id: "att_c1", kind: "condition", conditionType: "is_first_degree", label: "Is Connected?", branch: "main", parent_step_id: "att_s1", delayDays: 0, config_data: { wait_days: 7 } },
      
      // Branch B: If Connected is YES (At any check point)
      { id: "att_yes1", kind: "linkedin_endorse_skills", label: "Endorse Profile Skills", branch: "yes", parent_step_id: "att_c1", delayDays: 0, config_data: { skill_name: "" } },

      // Branch A: If Connected is STILL NO
      // Step 1: Like Post -> Wait 5 days
      { id: "att_no1", kind: "linkedin_post_reaction", label: "React to Recent Post", branch: "no", parent_step_id: "att_c1", delayDays: 5, config_data: { reaction_type: "LIKE" } },
      // Step 2: Follow -> Wait 7 days
      { id: "att_no2", kind: "linkedin_follow", label: "Follow Prospect", branch: "main", parent_step_id: "att_no1", delayDays: 7, config_data: {} },
      // Step 3: Check connection status again
      { id: "att_c2", kind: "condition", conditionType: "is_first_degree", label: "Is Connected (Check 2)?", branch: "main", parent_step_id: "att_no2", delayDays: 0, config_data: { wait_days: 7 } },

      // Sub-Branch A2 (If Connected - Yes)
      { id: "att_yes2", kind: "linkedin_endorse_skills", label: "Endorse Profile Skills", branch: "yes", parent_step_id: "att_c2", delayDays: 0, config_data: { skill_name: "" } },

      // Sub-Branch A1 (If Connected - No)
      // View Profile -> Wait 7 days
      { id: "att_no_conn1", kind: "linkedin_profile_visit", label: "Inspect Profile Again", branch: "no", parent_step_id: "att_c2", delayDays: 7, config_data: {} },
      // Like Post -> Wait 5 days
      { id: "att_no_conn2", kind: "linkedin_post_reaction", label: "Interact with Post", branch: "main", parent_step_id: "att_no_conn1", delayDays: 5, config_data: { reaction_type: "LIKE" } },
      // Check connection status a final time
      { id: "att_c3", kind: "condition", conditionType: "is_first_degree", label: "Is Connected (Final Check)?", branch: "main", parent_step_id: "att_no_conn2", delayDays: 0, config_data: { wait_days: 7 } },
      // If Yes
      { id: "att_yes3", kind: "linkedin_endorse_skills", label: "Endorse Profile Skills", branch: "yes", parent_step_id: "att_c3", delayDays: 0, config_data: { skill_name: "" } },
      // If Still No
      { id: "att_final_no1", kind: "linkedin_profile_visit", label: "Final Profile Inspection", branch: "no", parent_step_id: "att_c3", delayDays: 7, config_data: {} },
      { id: "att_final_no2", kind: "linkedin_post_reaction", label: "Final Post Engagement", branch: "main", parent_step_id: "att_final_no1", delayDays: 5, config_data: { reaction_type: "LIKE" } }
    ]
  },
  {
    id: "page-followers-win-flow",
    name: "Audience Win-Back Cadence",
    channels: ["LinkedIn"],
    desc: "A LinkedIn-only sequence designed to target followers of LinkedIn company pages with a similar audience (e.g., competitors, parallel-industry companies, complementary services) and convert them into leads by combining direct outreach with light engagement actions. Ideal for warming up audiences already interested in similar products or services.",
    category: "engage",
    steps: [
      { id: "pf_s1", kind: "linkedin_invitation", label: "Send Connection Request", branch: "main", parent_step_id: null, delayDays: 0, config_data: { message: "Hi {{firstName}}, noticed you follow relevant pages. Let's connect!", include_note: true } },
      { id: "pf_c1", kind: "condition", conditionType: "linkedin_accepted", label: "Is Connection Accepted?", branch: "main", parent_step_id: "pf_s1", delayDays: 0, config_data: { wait_days: 5 } },
      
      // Branch B: If Connection Request is ACCEPTED
      // Condition: Wait 1 hour after acceptance -> Endorse Skills
      { id: "pf_yes1", kind: "linkedin_endorse_skills", label: "Endorse Professional Skills", branch: "yes", parent_step_id: "pf_c1", delayDays: 1, delayUnit: "hours", config_data: { skill_name: "" } },
      // Step 2: Send Message -> Wait 3 days (Delay is 3 hours from Endorse Skills)
      { id: "pf_yes2", kind: "linkedin_message", label: "Welcome Greeting", branch: "main", parent_step_id: "pf_yes1", delayDays: 3, delayUnit: "hours", config_data: { message: "Thanks for connecting!" } },
      // Step 3: Send Message -> Wait 4 days
      { id: "pf_yes3", kind: "linkedin_message", label: "First Chat Follow-up", branch: "main", parent_step_id: "pf_yes2", delayDays: 3, config_data: { message: "Quick check regarding..." } },
      // Step 4: Like Post -> Wait 3 days
      { id: "pf_yes4", kind: "linkedin_post_reaction", label: "React to Recent Post", branch: "main", parent_step_id: "pf_yes3", delayDays: 4, config_data: { reaction_type: "LIKE" } },
      // Step 5: Send Message -> Wait 5 days
      { id: "pf_yes5", kind: "linkedin_message", label: "Inquire Collaboration", branch: "main", parent_step_id: "pf_yes4", delayDays: 3, config_data: { message: "Are you open to..." } },
      // Step 6: View Profile -> Wait 4 days
      { id: "pf_yes6", kind: "linkedin_profile_visit", label: "Re-examine Profile", branch: "main", parent_step_id: "pf_yes5", delayDays: 5, config_data: {} },
      // Step 7: Send Message -> No delay
      { id: "pf_yes7", kind: "linkedin_message", label: "Final Conversation Close", branch: "main", parent_step_id: "pf_yes6", delayDays: 4, config_data: { message: "Any updates?" } },

      // Branch A: If Connection Request is STILL NOT ACCEPTED
      // Step 1: Wait 5 days -> View Profile
      { id: "pf_no1", kind: "linkedin_profile_visit", label: "Inspect Profile", branch: "no", parent_step_id: "pf_c1", delayDays: 5, config_data: {} },
      // Step 2: Wait 7 days -> Like Post
      { id: "pf_no2", kind: "linkedin_post_reaction", label: "Interact with Post", branch: "main", parent_step_id: "pf_no1", delayDays: 7, config_data: { reaction_type: "LIKE" } },
      // Step 3: Wait 15 days -> Withdraw requests if not accepted yet
      { id: "pf_no3", kind: "linkedin_withdraw_invitation", label: "Retract Unaccepted Invite", branch: "main", parent_step_id: "pf_no2", delayDays: 15, config_data: {} }
    ]
  },
  {
    id: "event-attendee-outreach",
    name: "Event Participant Connection",
    channels: ["LinkedIn"],
    desc: "A LinkedIn sequence tailored for connecting with event attendees and turning them into leads. It blends light prospecting with engagement actions like profile visits and post interactions to build familiarity before outreach. Ideal for maintaining post-event momentum and nurturing relationships with relevant participants.",
    category: "engage",
    steps: [
      { id: "ev_s1", kind: "condition", conditionType: "is_first_degree", label: "Is Connected?", branch: "main", parent_step_id: null, delayDays: 0, config_data: {} },
      
      // Branch B: If Connected Status is YES (Already Connected)
      { id: "ev_yes1", kind: "linkedin_message", label: "Direct Attendee Greeting", branch: "yes", parent_step_id: "ev_s1", delayDays: 0, config_data: { message: "Hi {{firstName}}, great connecting at the event!" } },
      // Step 2: View Profile -> Wait 2 days
      { id: "ev_yes2", kind: "linkedin_profile_visit", label: "Inspect Attendee Profile", branch: "main", parent_step_id: "ev_yes1", delayDays: 2, config_data: {} },
      // Step 3: Send Message -> Wait 5 days
      { id: "ev_yes3", kind: "linkedin_message", label: "Direct Event Follow-up", branch: "main", parent_step_id: "ev_yes2", delayDays: 2, config_data: { message: "Just wanted to follow up..." } },
      // Step 4: Send Message -> No delay
      { id: "ev_yes4", kind: "linkedin_message", label: "Direct Collaboration Inquiry", branch: "main", parent_step_id: "ev_yes3", delayDays: 5, config_data: { message: "Are you open to..." } },

      // Branch A: If Connected Status is NO
      // Step 1: Send Invite
      { id: "ev_no1", kind: "linkedin_invitation", label: "Send Connection Invitation", branch: "no", parent_step_id: "ev_s1", delayDays: 0, config_data: { message: "Hi {{firstName}}, saw you also attended the webinar. Let's connect!", include_note: true } },
      { id: "ev_c2", kind: "condition", conditionType: "linkedin_accepted", label: "Is Invitation Accepted?", branch: "main", parent_step_id: "ev_no1", delayDays: 0, config_data: { wait_days: 7 } },

      // Sub-Branch A2 (If Request is ACCEPTED)
      // Wait 1 hour after acceptance -> Send Message
      { id: "ev_acc_yes1", kind: "linkedin_message", label: "Attendee Message", branch: "yes", parent_step_id: "ev_c2", delayDays: 1, delayUnit: "hours", config_data: { message: "Thanks for connecting!" } },
      // Wait 2 days -> View Profile
      { id: "ev_acc_yes2", kind: "linkedin_profile_visit", label: "Inspect Profile", branch: "main", parent_step_id: "ev_acc_yes1", delayDays: 2, config_data: {} },
      // Wait 3 days -> Send Message
      { id: "ev_acc_yes3", kind: "linkedin_message", label: "First Chat Follow-up", branch: "main", parent_step_id: "ev_acc_yes2", delayDays: 3, config_data: { message: "Quick check regarding..." } },
      // Wait 5 days -> Send Message
      { id: "ev_acc_yes4", kind: "linkedin_message", label: "Value Share", branch: "main", parent_step_id: "ev_acc_yes3", delayDays: 5, config_data: { message: "I wanted to share..." } },
      // Wait 5 days -> Send Message -> No delay
      { id: "ev_acc_yes5", kind: "linkedin_message", label: "Collaboration Pitch", branch: "main", parent_step_id: "ev_acc_yes4", delayDays: 5, config_data: { message: "Any updates?" } },

      // Sub-Branch A1 (If Request is STILL NOT ACCEPTED - wait 7 days)
      // Wait 7 days -> Like Post
      { id: "ev_acc_no1", kind: "linkedin_post_reaction", label: "React to Recent Post", branch: "no", parent_step_id: "ev_c2", delayDays: 7, config_data: { reaction_type: "LIKE" } },
      // Wait 7 days -> View Profile
      { id: "ev_acc_no2", kind: "linkedin_profile_visit", label: "Re-examine Profile", branch: "main", parent_step_id: "ev_acc_no1", delayDays: 7, config_data: {} },
      // Wait 3 days -> Withdraw requests if not accepted yet
      { id: "ev_acc_no3", kind: "linkedin_withdraw_invitation", label: "Retract Unaccepted Invite", branch: "main", parent_step_id: "ev_acc_no2", delayDays: 3, config_data: {} }
    ]
  },
  {
    id: "candidate-outreach",
    name: "Candidate Engagement Flow",
    channels: ["LinkedIn"],
    desc: "A LinkedIn sequence designed for thoughtful candidate engagement. It starts with profile views to spark awareness, followed by a connection request and well-timed follow-ups. Designed for recruiters who want a natural balance between outreach and engagement.",
    category: "recruit",
    steps: [
      { id: "cand_s1", kind: "linkedin_profile_visit", label: "View Profile", branch: "main", parent_step_id: null, delayDays: 0, config_data: {} },
      { id: "cand_c1", kind: "condition", conditionType: "is_first_degree", label: "Is Connected?", branch: "main", parent_step_id: "cand_s1", delayDays: 0, config_data: { wait_days: 1 } },
      
      // Branch B: If Connected Status is YES (Already Connected)
      { id: "cand_yes1", kind: "linkedin_message", label: "Direct Career Outreach", branch: "yes", parent_step_id: "cand_c1", delayDays: 0, config_data: { message: "Hi {{firstName}}, open to new roles?" } },
      // Step 2: Send Message -> Wait 3 days
      { id: "cand_yes2", kind: "linkedin_message", label: "Direct Role Details", branch: "main", parent_step_id: "cand_yes1", delayDays: 2, config_data: { message: "We have an open role that matches your skills." } },
      // Step 3: Endorse Skills -> Wait 5 days
      { id: "cand_yes3", kind: "linkedin_endorse_skills", label: "Endorse Candidate Skills", branch: "main", parent_step_id: "cand_yes2", delayDays: 3, config_data: { skill_name: "" } },
      // Step 4: Send Message -> No delay
      { id: "cand_yes4", kind: "linkedin_message", label: "Direct Interview Request", branch: "main", parent_step_id: "cand_yes3", delayDays: 5, config_data: { message: "Let me know your availability." } },

      // Branch A: If Connected Status is NO
      // Step 1: Send Invite
      { id: "cand_no1", kind: "linkedin_invitation", label: "Send Connection Invitation", branch: "no", parent_step_id: "cand_c1", delayDays: 0, config_data: { message: "Hi {{firstName}}, love your background. Let's connect!", include_note: true } },
      { id: "cand_c2", kind: "condition", conditionType: "linkedin_accepted", label: "Is Invitation Accepted?", branch: "main", parent_step_id: "cand_no1", delayDays: 0, config_data: { wait_days: 4 } },

      // Sub-Branch A2 (If Request is ACCEPTED)
      // Wait 1 hour after acceptance -> Send Message
      { id: "cand_acc_yes1", kind: "linkedin_message", label: "Welcome Greeting & Role Intro", branch: "yes", parent_step_id: "cand_c2", delayDays: 1, delayUnit: "hours", config_data: { message: "Thanks for connecting!" } },
      // Wait 2 days -> Endorse Skills
      { id: "cand_acc_yes2", kind: "linkedin_endorse_skills", label: "Endorse Professional Skills", branch: "main", parent_step_id: "cand_acc_yes1", delayDays: 2, config_data: { skill_name: "" } },
      // Wait 3 days -> Send Message
      { id: "cand_acc_yes3", kind: "linkedin_message", label: "First Chat Follow-up", branch: "main", parent_step_id: "cand_acc_yes2", delayDays: 3, config_data: { message: "We are hiring..." } },
      // Wait 5 days -> Send Message -> No delay
      { id: "cand_acc_yes4", kind: "linkedin_message", label: "Direct Interview Pitch", branch: "main", parent_step_id: "cand_acc_yes3", delayDays: 5, config_data: { message: "Let's chat." } },

      // Sub-Branch A1 (If Request is STILL NOT ACCEPTED - wait 4 days)
      // Wait 4 days -> Like Post
      { id: "cand_acc_no1", kind: "linkedin_post_reaction", label: "React to Recent Post", branch: "no", parent_step_id: "cand_c2", delayDays: 4, config_data: { reaction_type: "LIKE" } },
      // Wait 5 days -> View Profile
      { id: "cand_acc_no2", kind: "linkedin_profile_visit", label: "Inspect Profile Again", branch: "main", parent_step_id: "cand_acc_no1", delayDays: 5, config_data: {} },
      // Wait 20 days -> Withdraw requests if not accepted yet
      { id: "cand_acc_no3", kind: "linkedin_withdraw_invitation", label: "Retract Unaccepted Invite", branch: "main", parent_step_id: "cand_acc_no2", delayDays: 20, config_data: {} }
    ]
  },
  {
    id: "extended-candidate-outreach",
    name: "Candidate Multi-Touch Outreach",
    channels: ["LinkedIn", "Email"],
    desc: "A multi-channel sequence that combines LinkedIn engagement with personalized email follow-ups to maximize response rates. It checks connection status initially, then leverages profile visits, connection requests, and targeted emails to nurture interest from potential candidates.",
    category: "recruit",
    steps: [
      { id: "ext_s1", kind: "linkedin_profile_visit", label: "View Profile", branch: "main", parent_step_id: null, delayDays: 0, config_data: {} },
      { id: "ext_c1", kind: "condition", conditionType: "is_first_degree", label: "Is Connected?", branch: "main", parent_step_id: "ext_s1", delayDays: 0, config_data: { wait_days: 1 } },
      
      // Branch B: If Connected Status is YES (Already Connected)
      { id: "ext_yes1", kind: "linkedin_message", label: "Direct Career Outreach", branch: "yes", parent_step_id: "ext_c1", delayDays: 0, config_data: { message: "Hi {{firstName}}, open to new roles?" } },
      // Step 2: Send Message -> Wait 3 days
      { id: "ext_yes2", kind: "linkedin_message", label: "Direct Role Details", branch: "main", parent_step_id: "ext_yes1", delayDays: 2, config_data: { message: "We have an open role that matches your skills." } },
      // Step 3: Endorse Skills -> Wait 5 days
      { id: "ext_yes3", kind: "linkedin_endorse_skills", label: "Endorse Candidate Skills", branch: "main", parent_step_id: "ext_yes2", delayDays: 3, config_data: { skill_name: "" } },
      // Step 4: Send Message -> No delay
      { id: "ext_yes4", kind: "linkedin_message", label: "Direct Interview Request", branch: "main", parent_step_id: "ext_yes3", delayDays: 5, config_data: { message: "Let me know your availability." } },

      // Branch A: If Connected Status is NO
      // Step 1: Send Invite
      { id: "ext_no1", kind: "linkedin_invitation", label: "Send Connection Invitation", branch: "no", parent_step_id: "ext_c1", delayDays: 0, config_data: { message: "Hi {{firstName}}, love your background. Let's connect!", include_note: true } },
      { id: "ext_c2", kind: "condition", conditionType: "linkedin_accepted", label: "Is Invitation Accepted?", branch: "main", parent_step_id: "ext_no1", delayDays: 0, config_data: { wait_days: 2 } },

      // Sub-Branch A2 (If Request is ACCEPTED)
      // Wait 1 hour after acceptance -> Send Message
      { id: "ext_acc_yes1", kind: "linkedin_message", label: "Welcome Greeting & Role Intro", branch: "yes", parent_step_id: "ext_c2", delayDays: 1, delayUnit: "hours", config_data: { message: "Thanks for connecting!" } },
      // Wait 2 days -> Endorse Skills
      { id: "ext_acc_yes2", kind: "linkedin_endorse_skills", label: "Endorse Professional Skills", branch: "main", parent_step_id: "ext_acc_yes1", delayDays: 2, config_data: { skill_name: "" } },
      // Wait 3 days -> Send Message
      { id: "ext_acc_yes3", kind: "linkedin_message", label: "First Chat Follow-up", branch: "main", parent_step_id: "ext_acc_yes2", delayDays: 3, config_data: { message: "We are hiring..." } },
      // Wait 5 days -> Send Message -> No delay
      { id: "ext_acc_yes4", kind: "linkedin_message", label: "Direct Interview Pitch", branch: "main", parent_step_id: "ext_acc_yes3", delayDays: 5, config_data: { message: "Let's chat." } },

      // Sub-Branch A1 (If Request is STILL NOT ACCEPTED - wait 2 days)
      // Wait 2 days -> View Profile
      { id: "ext_acc_no1", kind: "linkedin_profile_visit", label: "Inspect Profile Again", branch: "no", parent_step_id: "ext_c2", delayDays: 2, config_data: {} },
      // Wait 25 days -> Like Post
      { id: "ext_acc_no2", kind: "linkedin_post_reaction", label: "React to Recent Post", branch: "main", parent_step_id: "ext_acc_no1", delayDays: 25, config_data: { reaction_type: "LIKE" } },
      // Wait 1 day -> Withdraw Invite
      { id: "ext_acc_no3", kind: "linkedin_withdraw_invitation", label: "Retract Unaccepted Invite", branch: "main", parent_step_id: "ext_acc_no2", delayDays: 1, config_data: {} },
      // Check Email Availability
      { id: "ext_c3", kind: "condition", conditionType: "has_email", label: "Verify Professional Email", branch: "main", parent_step_id: "ext_acc_no3", delayDays: 0, config_data: {} },
      // If Email Available (Yes)
      { id: "ext_email1", kind: "email", label: "Initial Email Pitch", branch: "yes", parent_step_id: "ext_c3", delayDays: 0, config_data: { subject: "Career opportunity", body: "<p>Hi {{firstName}}...</p>" } },
      { id: "ext_email2", kind: "email", label: "First Email Follow-up", branch: "main", parent_step_id: "ext_email1", delayDays: 5, config_data: { subject: "Following up: Career choice", body: "<p>Hi {{firstName}}...</p>" } }
    ]
  },
  {
    id: "c-level-talent-sourcing",
    name: "Executive Sourcing Sequence",
    channels: ["LinkedIn"],
    desc: "A LinkedIn sequence designed for sourcing senior executives and top-level candidates. It features fewer but well-timed follow-ups, longer delays between messages, and additional engagement actions to increase chances of building trust and receive a response. Ideal for recruiters targeting C-level talent who value a respectful, non-intrusive outreach approach.",
    category: "recruit",
    steps: [
      { id: "clt_s1", kind: "linkedin_profile_visit", label: "Inspect Executive Profile", branch: "main", parent_step_id: null, delayDays: 0, config_data: {} },
      { id: "clt_s2", kind: "linkedin_follow", label: "Follow Executive", branch: "main", parent_step_id: "clt_s1", delayDays: 2, config_data: {} },
      { id: "clt_s3", kind: "linkedin_post_reaction", label: "React to Recent Post", branch: "main", parent_step_id: "clt_s2", delayDays: 3, config_data: { reaction_type: "LIKE" } },
      { id: "clt_s4", kind: "linkedin_invitation", label: "Send Connection Request", branch: "main", parent_step_id: "clt_s3", delayDays: 3, config_data: { message: "Hi {{firstName}}, love your insights. Let's connect!", include_note: true } },
      { id: "clt_c1", kind: "condition", conditionType: "linkedin_accepted", label: "Is Connection Accepted?", branch: "main", parent_step_id: "clt_s4", delayDays: 0, config_data: { wait_days: 7 } },
      
      // Branch B: If Connection Request is ACCEPTED
      // Condition: Wait 2 hours after acceptance
      { id: "clt_yes1", kind: "linkedin_message", label: "Executive Greeting", branch: "yes", parent_step_id: "clt_c1", delayDays: 2, delayUnit: "hours", config_data: { message: "Hi {{firstName}}, thanks for connecting." } },
      // Step 2: Endorse Skills -> Wait 7 days
      { id: "clt_yes2", kind: "linkedin_endorse_skills", label: "Endorse Executive Skills", branch: "main", parent_step_id: "clt_yes1", delayDays: 6, config_data: { skill_name: "" } },
      // Step 3: Send Message -> No delay
      { id: "clt_yes3", kind: "linkedin_message", label: "Executive Opportunity Pitch", branch: "main", parent_step_id: "clt_yes2", delayDays: 7, config_data: { message: "Wanted to connect regarding..." } },

      // Branch A: If Connection Request is STILL NOT ACCEPTED
      // Step 1: Wait 7 days -> Like Post
      { id: "clt_no1", kind: "linkedin_post_reaction", label: "Interact with Post", branch: "no", parent_step_id: "clt_c1", delayDays: 7, config_data: { reaction_type: "LIKE" } },
      // Step 2: Wait 10 days -> View Profile
      { id: "clt_no2", kind: "linkedin_profile_visit", label: "Inspect Profile", branch: "main", parent_step_id: "clt_no1", delayDays: 10, config_data: {} },
      // Step 3: Wait 7 days -> Like Post
      { id: "clt_no3", kind: "linkedin_post_reaction", label: "Interact with Profile Insights", branch: "main", parent_step_id: "clt_no2", delayDays: 7, config_data: { reaction_type: "LIKE" } },
      // Step 4: Wait 7 days -> Withdraw requests if not accepted yet
      { id: "clt_no4", kind: "linkedin_withdraw_invitation", label: "Retract Unaccepted Invite", branch: "main", parent_step_id: "clt_no3", delayDays: 7, config_data: {} }
    ]
  },
  {
    id: "talent-pool-nurturing",
    name: "Talent Pipeline Nurturing",
    channels: ["LinkedIn"],
    desc: "A long-term LinkedIn sequence focused on building relationships with potential candidates for future opportunities. It starts with a connection request and a thank-you message, followed by occasional engagement actions over time. Perfect for recruiters who want to stay top of mind and maintain meaningful connections within their talent pool.",
    category: "recruit",
    steps: [
      { id: "tpn_s1", kind: "linkedin_invitation", label: "Send Connection Invitation", branch: "main", parent_step_id: null, delayDays: 0, config_data: { message: "Hi {{firstName}}, would love to connect.", include_note: true } },
      { id: "tpn_c1", kind: "condition", conditionType: "linkedin_accepted", label: "Is Connection Accepted?", branch: "main", parent_step_id: "tpn_s1", delayDays: 0, config_data: { wait_days: 7 } },
      
      // Branch B: If Connection Request is ACCEPTED
      // Condition: Wait 1 hour after acceptance -> Send Message
      { id: "tpn_yes1", kind: "linkedin_message", label: "Welcome Greeting & Thank You", branch: "yes", parent_step_id: "tpn_c1", delayDays: 1, delayUnit: "hours", config_data: { message: "Hi {{firstName}}, thanks for connecting." } },
      // Step 2: View Profile -> Wait 7 days (Wait 14 days after Welcome Message)
      { id: "tpn_yes2", kind: "linkedin_profile_visit", label: "Inspect Profile", branch: "main", parent_step_id: "tpn_yes1", delayDays: 14, config_data: {} },
      // Step 3: Like Post -> Wait 7 days
      { id: "tpn_yes3", kind: "linkedin_post_reaction", label: "React to Recent Post", branch: "main", parent_step_id: "tpn_yes2", delayDays: 7, config_data: { reaction_type: "LIKE" } },
      // Step 4: Endorse Skills -> Wait 15 days
      { id: "tpn_yes4", kind: "linkedin_endorse_skills", label: "Endorse Candidate Skills", branch: "main", parent_step_id: "tpn_yes3", delayDays: 7, config_data: { skill_name: "" } },
      // Step 5: View Profile -> Wait 15 days
      { id: "tpn_yes5", kind: "linkedin_profile_visit", label: "Inspect Candidate Profile Again", branch: "main", parent_step_id: "tpn_yes4", delayDays: 15, config_data: {} },
      // Step 6: Like Post -> No delay
      { id: "tpn_yes6", kind: "linkedin_post_reaction", label: "Interact with Profile Activity", branch: "main", parent_step_id: "tpn_yes5", delayDays: 15, config_data: { reaction_type: "LIKE" } },

      // Branch A: If Connection Request is STILL NOT ACCEPTED
      // Step 1: Wait 7 days -> View Profile
      { id: "tpn_no1", kind: "linkedin_profile_visit", label: "Inspect Profile", branch: "no", parent_step_id: "tpn_c1", delayDays: 7, config_data: {} },
      // Step 2: Wait 7 days -> Like Post
      { id: "tpn_no2", kind: "linkedin_post_reaction", label: "Interact with Post", branch: "main", parent_step_id: "tpn_no1", delayDays: 7, config_data: { reaction_type: "LIKE" } },
      // Step 3: Wait 15 days -> Withdraw requests if not accepted yet
      { id: "tpn_no3", kind: "linkedin_withdraw_invitation", label: "Retract Unaccepted Invite", branch: "main", parent_step_id: "tpn_no2", delayDays: 15, config_data: {} }
    ]
  },
  {
    id: "network-nurturing",
    name: "Warm Contact Engagement",
    channels: ["LinkedIn"],
    desc: "A light-touch LinkedIn sequence designed to keep your professional network warm through periodic engagement actions like profile visits, likes, and skills endorsements. With long delays between interactions, it helps to stay visible and maintain relationships naturally - without sending direct messages.",
    category: "engage",
    steps: [
      { id: "nn_s1", kind: "linkedin_profile_visit", label: "Inspect Warm Connection Profile", branch: "main", parent_step_id: null, delayDays: 0, config_data: {} },
      { id: "nn_s2", kind: "linkedin_endorse_skills", label: "Endorse Professional Skills", branch: "main", parent_step_id: "nn_s1", delayDays: 0, config_data: { skill_name: "" } },
      { id: "nn_s3", kind: "linkedin_endorse_skills", label: "Endorse Additional Skills", branch: "main", parent_step_id: "nn_s2", delayDays: 3, config_data: { skill_name: "" } },
      { id: "nn_s4", kind: "linkedin_message", label: "Network Touch Message", branch: "main", parent_step_id: "nn_s3", delayDays: 3, config_data: { message: "Hi {{firstName}}, noticed your great work." } },
      { id: "nn_s5", kind: "linkedin_endorse_skills", label: "Endorse Core Strengths", branch: "main", parent_step_id: "nn_s4", delayDays: 5, config_data: { skill_name: "" } },
      { id: "nn_s6", kind: "linkedin_endorse_skills", label: "Endorse Domain Expertise", branch: "main", parent_step_id: "nn_s5", delayDays: 7, config_data: { skill_name: "" } }
    ]
  },
  {
    id: "skill-endorsement-exchange",
    name: "Mutual Endorsement Exchange",
    channels: ["LinkedIn"],
    desc: "A LinkedIn engagement sequence focused on mutual skill endorsements to strengthen relationships and boost profile credibility. By endorsing your connections’ skills, you prompt them to endorse you back - a simple yet effective way to build trust and recognition.",
    category: "engage",
    steps: [
      { id: "see_s1", kind: "linkedin_message", label: "Exchange Inquiry Message", branch: "main", parent_step_id: null, delayDays: 0, config_data: { message: "Hi {{firstName}}, would you be open to endorsing some of my skills? Happy to do the same!" } },
      { id: "see_c1", kind: "condition", conditionType: "linkedin_message_opened", label: "Was Message Opened?", branch: "main", parent_step_id: "see_s1", delayDays: 0, config_data: { wait_days: 10 } },
      
      // Branch B: If Viewed Message is YES
      { id: "see_yes1", kind: "linkedin_message", label: "Appreciative Message", branch: "yes", parent_step_id: "see_c1", delayDays: 0, config_data: { message: "Thanks for reading. Endorsed yours!" } },
      // Step 2: Endorse Skills -> Wait 5 days
      { id: "see_yes2", kind: "linkedin_endorse_skills", label: "Endorse Connections Skills", branch: "main", parent_step_id: "see_yes1", delayDays: 5, config_data: { skill_name: "" } },
      // Step 3: Like Post -> Wait 5 days
      { id: "see_yes3", kind: "linkedin_post_reaction", label: "React to Connections Post", branch: "main", parent_step_id: "see_yes2", delayDays: 5, config_data: { reaction_type: "LIKE" } },
      // Step 4: Send Message -> No delay
      { id: "see_yes4", kind: "linkedin_message", label: "Final Closing Message", branch: "main", parent_step_id: "see_yes3", delayDays: 5, config_data: { message: "Hope we keep in touch!" } },

      // Branch A: If Viewed Message is NO
      { id: "see_no1", kind: "linkedin_message", label: "Friendly Message Bump", branch: "no", parent_step_id: "see_c1", delayDays: 0, config_data: { message: "Hi {{firstName}}, bumping this query." } },
      // Step 2: Endorse Skills -> Wait 5 days
      { id: "see_no2", kind: "linkedin_endorse_skills", label: "Endorse Prospect Skills", branch: "main", parent_step_id: "see_no1", delayDays: 5, config_data: { skill_name: "" } },
      // Step 3: Like Post -> Wait 5 days
      { id: "see_no3", kind: "linkedin_post_reaction", label: "Interact with Post", branch: "main", parent_step_id: "see_no2", delayDays: 5, config_data: { reaction_type: "LIKE" } },
      // Step 4: Send Message -> No delay
      { id: "see_no4", kind: "linkedin_message", label: "Final Follow-up Touch", branch: "main", parent_step_id: "see_no3", delayDays: 5, config_data: { message: "Best regards!" } }
    ]
  },
  {
    id: "company-follow-request",
    name: "Brand Page Growth Flow",
    channels: ["LinkedIn"],
    desc: "A LinkedIn sequence designed to grow your company’s following and visibility. It combines personalized messages with light engagement actions to encourage connections to follow your company page and stay updated with your brand’s latest news and initiatives.",
    category: "connect",
    steps: [
      { id: "cfr_s1", kind: "linkedin_message", label: "Page Follow Invitation Message", branch: "main", parent_step_id: null, delayDays: 0, config_data: { message: "Hi {{firstName}}, we just launched our company page. Would love a follow!" } },
      { id: "cfr_c1", kind: "condition", conditionType: "linkedin_message_opened", label: "Was Message Opened?", branch: "main", parent_step_id: "cfr_s1", delayDays: 0, config_data: { wait_days: 10 } },
      
      // Branch B: If Viewed Message is YES
      { id: "cfr_yes1", kind: "linkedin_message", label: "Appreciative Message", branch: "yes", parent_step_id: "cfr_c1", delayDays: 0, config_data: { message: "Thanks for reading, appreciated!" } },
      // Step 2: Endorse Skills -> Wait 5 days
      { id: "cfr_yes2", kind: "linkedin_endorse_skills", label: "Endorse Connections Skills", branch: "main", parent_step_id: "cfr_yes1", delayDays: 5, config_data: { skill_name: "" } },
      // Step 3: Like Post -> Wait 5 days
      { id: "cfr_yes3", kind: "linkedin_post_reaction", label: "React to Connections Post", branch: "main", parent_step_id: "cfr_yes2", delayDays: 5, config_data: { reaction_type: "LIKE" } },
      // Step 4: Send Message -> No delay
      { id: "cfr_yes4", kind: "linkedin_message", label: "Final Closing Message", branch: "main", parent_step_id: "cfr_yes3", delayDays: 5, config_data: { message: "Stay in touch!" } },

      // Branch A: If Viewed Message is NO
      { id: "cfr_no1", kind: "linkedin_message", label: "Friendly Message Bump", branch: "no", parent_step_id: "cfr_c1", delayDays: 0, config_data: { message: "Friendly bump." } },
      // Step 2: Endorse Skills -> Wait 5 days
      { id: "cfr_no2", kind: "linkedin_endorse_skills", label: "Endorse Prospect Skills", branch: "main", parent_step_id: "cfr_no1", delayDays: 5, config_data: { skill_name: "" } },
      // Step 3: Like Post -> Wait 5 days
      { id: "cfr_no3", kind: "linkedin_post_reaction", label: "Interact with Post", branch: "main", parent_step_id: "cfr_no2", delayDays: 5, config_data: { reaction_type: "LIKE" } },
      // Step 4: Send Message -> No delay
      { id: "cfr_no4", kind: "linkedin_message", label: "Final Follow-up Touch", branch: "main", parent_step_id: "cfr_no3", delayDays: 5, config_data: { message: "Best!" } }
    ]
  },
  {
    id: "podcast-webinar-invite",
    name: "Media & Event Invitation Flow",
    channels: ["LinkedIn"],
    desc: "A well-structured outreach flow crafted to promote upcoming podcasts or webinars and boost attendance. It blends personalized invitations with subtle engagement actions and timely follow-ups to drive interest, increase visibility, and encourage your connections to join the event.",
    category: "generate",
    steps: [
      { id: "pod_s1", kind: "linkedin_profile_visit", label: "View Profile", branch: "main", parent_step_id: null, delayDays: 0, config_data: {} },
      { id: "pod_s2", kind: "linkedin_message", label: "Event Invitation Message", branch: "main", parent_step_id: "pod_s1", delayDays: 1, config_data: { message: "Hi {{firstName}}, would love to invite you to our webinar." } },
      { id: "pod_c1", kind: "condition", conditionType: "linkedin_message_opened", label: "Was Message Opened?", branch: "main", parent_step_id: "pod_s2", delayDays: 0, config_data: { wait_days: 3 } },
      
      // Branch B: If Viewed Message is YES
      { id: "pod_yes1", kind: "linkedin_profile_visit", label: "Inspect Engaged Profile", branch: "yes", parent_step_id: "pod_c1", delayDays: 0, config_data: {} },
      // Step 2: Send Message -> Wait 3 days
      { id: "pod_yes2", kind: "linkedin_message", label: "Provide Event Details", branch: "main", parent_step_id: "pod_yes1", delayDays: 1, config_data: { message: "Here is the link to register..." } },
      // Step 3: Like Post -> Wait 1 day
      { id: "pod_yes3", kind: "linkedin_post_reaction", label: "React to Engaged Post", branch: "main", parent_step_id: "pod_yes2", delayDays: 3, config_data: { reaction_type: "LIKE" } },
      // Step 4: Send Message -> Wait 4 days
      { id: "pod_yes4", kind: "linkedin_message", label: "Event Reminder Message", branch: "main", parent_step_id: "pod_yes3", delayDays: 1, config_data: { message: "Reminder: Event starts soon!" } },
      // Step 5: View Profile -> Wait 1 day
      { id: "pod_yes5", kind: "linkedin_profile_visit", label: "Final Profile Check", branch: "main", parent_step_id: "pod_yes4", delayDays: 4, config_data: {} },
      // Step 6: Send Message -> No delay
      { id: "pod_yes6", kind: "linkedin_message", label: "Final Seat Confirmation", branch: "main", parent_step_id: "pod_yes5", delayDays: 1, config_data: { message: "Looking forward to seeing you there." } },

      // Branch A: If Viewed Message is NO
      { id: "pod_no1", kind: "linkedin_profile_visit", label: "Re-inspect Profile", branch: "no", parent_step_id: "pod_c1", delayDays: 0, config_data: {} },
      // Step 2: Send Message -> Wait 1 day
      { id: "pod_no2", kind: "linkedin_message", label: "Friendly Message Bump", branch: "main", parent_step_id: "pod_no1", delayDays: 1, config_data: { message: "Bumping this invite..." } },
      // Step 3: Like Post -> Wait 1 day
      { id: "pod_no3", kind: "linkedin_post_reaction", label: "Interact with Post", branch: "main", parent_step_id: "pod_no2", delayDays: 1, config_data: { reaction_type: "LIKE" } },
      // Step 4: Send Message -> Wait 1 day -> End
      { id: "pod_no4", kind: "linkedin_message", label: "Final Follow-up Touch", branch: "main", parent_step_id: "pod_no3", delayDays: 1, config_data: { message: "Best regards!" } }
    ]
  },
  {
    id: "partnership-builder",
    name: "Strategic Partnership Flow",
    channels: ["LinkedIn", "Email"],
    desc: "A balanced multi-channel sequence designed to build meaningful business partnerships. It starts with LinkedIn outreach and engagement actions to spark interest, then continues via email if the connection request isn’t accepted. Ideal for creating authentic, long-term collaborations without overwhelming your prospects.",
    category: "generate",
    steps: [
      { id: "part_s1", kind: "linkedin_profile_visit", label: "Inspect Partner Profile", branch: "main", parent_step_id: null, delayDays: 0, config_data: {} },
      { id: "part_s2", kind: "linkedin_invitation", label: "Send Partnership Connection", branch: "main", parent_step_id: "part_s1", delayDays: 2, config_data: { message: "Hi {{firstName}}, would love to connect to discuss potential partnerships.", include_note: true } },
      { id: "part_c1", kind: "condition", conditionType: "linkedin_accepted", label: "Is Connection Accepted?", branch: "main", parent_step_id: "part_s2", delayDays: 0, config_data: { wait_days: 7 } },
      // Branch B: If Connection Request is ACCEPTED
      { id: "part_yes1", kind: "linkedin_message", label: "Initial Collaboration Proposal", branch: "yes", parent_step_id: "part_c1", delayDays: 2, delayUnit: "hours", config_data: { message: "Hi {{firstName}}, thanks for connecting. Would love to share..." } },
      { id: "part_yes2", kind: "linkedin_post_reaction", label: "Engage with Partner Activity", branch: "main", parent_step_id: "part_yes1", delayDays: 7, config_data: { reaction_type: "LIKE" } },
      { id: "part_yes3", kind: "linkedin_message", label: "Partnership Value Message", branch: "main", parent_step_id: "part_yes2", delayDays: 7, config_data: { message: "Are you free next week?" } },
      { id: "part_yes4", kind: "linkedin_endorse_skills", label: "Endorse Partner Strengths", branch: "main", parent_step_id: "part_yes3", delayDays: 10, config_data: { skill_name: "" } },
      { id: "part_yes5", kind: "linkedin_message", label: "Final Partnership Follow-up", branch: "main", parent_step_id: "part_yes4", delayDays: 10, config_data: { message: "Hope to hear back." } },
      // Branch A: If Connection Request is STILL NOT ACCEPTED
      { id: "part_no1", kind: "linkedin_post_reaction", label: "Interact with Unconnected Activity", branch: "no", parent_step_id: "part_c1", delayDays: 7, config_data: { reaction_type: "LIKE" } },
      { id: "part_no2", kind: "linkedin_post_reaction", label: "Follow-up Engagement Reaction", branch: "main", parent_step_id: "part_no1", delayDays: 10, config_data: { reaction_type: "LIKE" } },
      { id: "part_c2", kind: "condition", conditionType: "has_email", label: "Verify Direct Contact Email", branch: "main", parent_step_id: "part_no2", delayDays: 7, config_data: {} },
      // Sub-Branch A2: If Email Available - Yes
      { id: "part_email1", kind: "email", label: "Partnership Email Outreach", branch: "yes", parent_step_id: "part_c2", delayDays: 0, config_data: { subject: "Partnership inquiry", body: "<p>Hi {{firstName}}...</p>" } },
      { id: "part_email2", kind: "email", label: "Partnership Email Follow-up", branch: "main", parent_step_id: "part_email1", delayDays: 10, config_data: { subject: "Partnership details", body: "<p>Hi {{firstName}}...</p>" } },
      // Sub-Branch A1: If Email NOT Available - No
      { id: "part_no_email", kind: "linkedin_withdraw_invitation", label: "Retract Unaccepted Invite", branch: "no", parent_step_id: "part_c2", delayDays: 0, config_data: {} }
    ]
  },
  {
    id: "pr-influencer-flow",
    name: "Media & Influencer Outreach",
    channels: ["LinkedIn", "Email"],
    desc: "A well-paced outreach sequence crafted to connect with influencers, PR professionals, and media partners while respecting their busy inboxes and message overload. It combines engagement actions like post likes and profile visits with well-spaced follow-ups to build visibility without being intrusive. Perfect for establishing genuine relationships and collaboration opportunities with industry voices.",
    category: "connect",
    steps: [
      { id: "pr_s1", kind: "linkedin_profile_visit", label: "Inspect Influencer Profile", branch: "main", parent_step_id: null, delayDays: 0, config_data: {} },
      { id: "pr_s2", kind: "linkedin_invitation", label: "Send Influencer Connection", branch: "main", parent_step_id: "pr_s1", delayDays: 2, config_data: { message: "Hi {{firstName}}, follow your work closely. Let's connect!", include_note: true } },
      { id: "pr_c1", kind: "condition", conditionType: "linkedin_accepted", label: "Is Connection Accepted?", branch: "main", parent_step_id: "pr_s2", delayDays: 0, config_data: { wait_days: 7 } },
      
      // Branch B: If Connection Request is ACCEPTED
      { id: "pr_yes1", kind: "linkedin_follow", label: "Follow Influencer Profile", branch: "yes", parent_step_id: "pr_c1", delayDays: 2, delayUnit: "hours", config_data: {} },
      { id: "pr_yes2", kind: "linkedin_message", label: "Appreciative Intro Message", branch: "main", parent_step_id: "pr_yes1", delayDays: 0, config_data: { message: "Hi {{firstName}}, thanks for connecting. Loved your recent post about..." } },
      { id: "pr_yes3", kind: "linkedin_post_reaction", label: "Engage with Influencer Activity", branch: "main", parent_step_id: "pr_yes2", delayDays: 6, config_data: { reaction_type: "LIKE" } },
      { id: "pr_yes4", kind: "linkedin_message", label: "Collaboration Proposal", branch: "main", parent_step_id: "pr_yes3", delayDays: 7, config_data: { message: "Quick thought regarding your niche..." } },
      { id: "pr_yes5", kind: "linkedin_post_reaction", label: "Interact with Latest Insights", branch: "main", parent_step_id: "pr_yes4", delayDays: 10, config_data: { reaction_type: "LIKE" } },
      { id: "pr_yes6", kind: "linkedin_message", label: "Final PR Touchpoint", branch: "main", parent_step_id: "pr_yes5", delayDays: 7, config_data: { message: "Keep in touch!" } },
      
      // Branch A: If Connection Request is STILL NOT ACCEPTED
      { id: "pr_no1", kind: "linkedin_post_reaction", label: "Interact with Influencer Post", branch: "no", parent_step_id: "pr_c1", delayDays: 7, config_data: { reaction_type: "LIKE" } },
      { id: "pr_no2", kind: "linkedin_post_reaction", label: "Engage with Secondary Post", branch: "main", parent_step_id: "pr_no1", delayDays: 7, config_data: { reaction_type: "LIKE" } },
      { id: "pr_c2", kind: "condition", conditionType: "has_email", label: "Verify Influencer Email", branch: "main", parent_step_id: "pr_no2", delayDays: 7, config_data: {} },
      // Sub-Branch A2: If Email Available - Yes
      { id: "pr_email1", kind: "email", label: "PR Partnership Outreach", branch: "yes", parent_step_id: "pr_c2", delayDays: 0, config_data: { subject: "PR reachout", body: "<p>Hi {{firstName}}...</p>" } },
      { id: "pr_email2", kind: "email", label: "PR Partnership Follow-up", branch: "main", parent_step_id: "pr_email1", delayDays: 10, config_data: { subject: "Collaboration options", body: "<p>Hi {{firstName}}...</p>" } },
      // Sub-Branch A1: If Email NOT Available - No
      { id: "pr_no_email", kind: "linkedin_withdraw_invitation", label: "Retract Unaccepted Invite", branch: "no", parent_step_id: "pr_c2", delayDays: 0, config_data: {} }
    ]
  },
  {
    id: "industry-peer-connect",
    name: "Professional Peer Connection",
    channels: ["LinkedIn", "Email"],
    desc: "A professional outreach flow designed to connect with peers in your industry and foster long-term relationships. It combines LinkedIn engagement with light follow-ups and email outreach (if not connected) to encourage knowledge sharing and potential collaboration opportunities.",
    category: "connect",
    steps: [
      { id: "peer_s1", kind: "linkedin_invitation", label: "Send Peer Connection", branch: "main", parent_step_id: null, delayDays: 0, config_data: { message: "Hi {{firstName}}, would love to connect with peers in my industry.", include_note: true } },
      { id: "peer_c1", kind: "condition", conditionType: "linkedin_accepted", label: "Is Connection Accepted?", branch: "main", parent_step_id: "peer_s1", delayDays: 0, config_data: { wait_days: 7 } },
      
      // Branch B: If Connection Request is ACCEPTED
      { id: "peer_yes1", kind: "linkedin_follow", label: "Follow Peer Profile", branch: "yes", parent_step_id: "peer_c1", delayDays: 2, delayUnit: "hours", config_data: {} },
      { id: "peer_yes2", kind: "linkedin_message", label: "Appreciative Intro Message", branch: "main", parent_step_id: "peer_yes1", delayDays: 0, config_data: { message: "Hi {{firstName}}, thanks for connecting. Happy to be in your network!" } },
      { id: "peer_yes3", kind: "linkedin_profile_visit", label: "Inspect Peer Insights", branch: "main", parent_step_id: "peer_yes2", delayDays: 6, config_data: {} },
      { id: "peer_yes4", kind: "linkedin_message", label: "Knowledge Sharing Proposal", branch: "main", parent_step_id: "peer_yes3", delayDays: 7, config_data: { message: "Quick thought regarding..." } },
      { id: "peer_yes5", kind: "linkedin_endorse_skills", label: "Endorse Peer Strengths", branch: "main", parent_step_id: "peer_yes4", delayDays: 10, config_data: { skill_name: "" } },
      { id: "peer_yes6", kind: "linkedin_message", label: "Final Peer Touchpoint", branch: "main", parent_step_id: "peer_yes5", delayDays: 7, config_data: { message: "Best regards!" } },
      
      // Branch A: If Connection Request is STILL NOT ACCEPTED
      { id: "peer_no1", kind: "linkedin_post_reaction", label: "Interact with Peer Post", branch: "no", parent_step_id: "peer_c1", delayDays: 7, config_data: { reaction_type: "LIKE" } },
      { id: "peer_no2", kind: "linkedin_profile_visit", label: "Inspect Peer Profile", branch: "main", parent_step_id: "peer_no1", delayDays: 7, config_data: {} },
      { id: "peer_c2", kind: "condition", conditionType: "has_email", label: "Verify Direct Email", branch: "main", parent_step_id: "peer_no2", delayDays: 7, config_data: {} },
      // Sub-Branch A2: If Email Available - Yes
      { id: "peer_email1", kind: "email", label: "Peer Collaboration Outreach", branch: "yes", parent_step_id: "peer_c2", delayDays: 0, config_data: { subject: "Industry connection", body: "<p>Hi {{firstName}}...</p>" } },
      { id: "peer_email2", kind: "email", label: "Peer Collaboration Follow-up", branch: "main", parent_step_id: "peer_email1", delayDays: 10, config_data: { subject: "Peer insights", body: "<p>Hi {{firstName}}...</p>" } },
      // Sub-Branch A1: If Email NOT Available - No
      { id: "peer_no_email", kind: "linkedin_withdraw_invitation", label: "Retract Unaccepted Invite", branch: "no", parent_step_id: "peer_c2", delayDays: 0, config_data: {} }
    ]
  }
];
