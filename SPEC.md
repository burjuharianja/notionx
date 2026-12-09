\# Build a Couple Workspace Web App — Little Space ♡



Act as a senior full-stack developer and UI/UX designer.



Build a lightweight, responsive, private couple workspace web application called \*\*Little Space\*\*.



\## 1. Product Vision



Little Space is a small shared digital space for two people to organize their daily activities, manage tasks, save notes, and plan things together.



The application should feel like a simplified combination of Notion and Todoist, but with a warmer, more personal, minimal, and cute design.



The goal is NOT to recreate Notion. Keep the application compact, fast, intuitive, and easy to use.



Tagline: "A little space for the two of us ♡"



\## 2. Tech Stack



Use the following technologies:



\- React + Vite

\- TypeScript

\- Tailwind CSS

\- Supabase (PostgreSQL database and authentication)

\- Lucide React (icons)

\- Vercel (deployment)



Requirements:

\- Use functional React components and hooks.

\- Use reusable components.

\- Keep the code clean and maintainable.

\- Avoid unnecessary dependencies.

\- Optimize performance and bundle size.

\- Do not use a heavy UI component library.



\## 3. Design Direction



Visual style:

\- Minimalist, cozy, elegant, and slightly romantic.

\- Soft pastel color palette.

\- Warm off-white background.

\- Muted pink, lavender, and sage green accents.

\- Rounded cards and subtle shadows.

\- Clean typography.

\- Plenty of whitespace.

\- Smooth but subtle transitions.



Avoid:

\- Excessive animations.

\- Too many decorative elements.

\- Overly childish designs.

\- Crowded dashboards.

\- Excessive gradients.



The interface must be responsive and mobile-first.



\## 4. Application Structure



Create the following pages:



\### A. Dashboard (/)



The main landing page after login.



Components:

\- Personalized greeting.

\- Current date.

\- Small welcome message.

\- Today's tasks.

\- Upcoming deadlines.

\- Task completion progress.

\- Quick-add task button.

\- Recently added notes.

\- Shared activity summary.



Example greeting:

"Hello, you two! ♡"

"Let's make today a little better."



\### B. Tasks (/tasks)



A shared task management page.



Features:

\- Create tasks.

\- Edit tasks.

\- Delete tasks.

\- Mark tasks as completed.

\- Set due dates.

\- Set priority (Low, Medium, High).

\- Assign tasks to either partner.

\- Add task descriptions.

\- Filter by status, priority, and assignee.

\- Search tasks.



Provide two views:

1\. List View.

2\. Kanban View (To Do, In Progress, Done).



\### C. Little Notes (/notes)



A simple shared notes section.



Features:

\- Create notes.

\- Edit notes.

\- Delete notes.

\- Add a title and content.

\- Display notes as compact cards.

\- Show creation and update dates.



\### D. Bucket List (/bucket-list)



A shared list of things the couple wants to do together.



Examples:

\- Visit a new city.

\- Watch a movie together.

\- Try a new restaurant.

\- Have a picnic.



Features:

\- Add bucket list items.

\- Mark items as completed.

\- Edit and delete items.

\- Optional category.

\- Display completion progress.



\### E. Settings (/settings)



Features:

\- User profile.

\- Display partner information.

\- Update display name.

\- Logout.



\## 5. Authentication \& Shared Workspace



Use Supabase Authentication.



Requirements:

\- Email and password registration.

\- Login and logout.

\- Protected routes.

\- Each user belongs to a shared couple workspace.

\- Both partners can access and manage shared tasks, notes, and bucket list items.

\- Display who created or was assigned each task.



For the MVP:

\- Support exactly two members per workspace.

\- Create a simple workspace invitation mechanism using a unique invite code.

\- The first registered user creates the workspace.

\- The second user joins using the invite code.



Implement proper Row Level Security (RLS) policies in Supabase.



Users must only access data belonging to their own workspace.



Never expose the Supabase service role key in frontend code.



\## 6. Database Design



Create the following tables:



\### profiles

\- id (UUID, references auth.users)

\- display\_name

\- avatar\_url

\- created\_at



\### workspaces

\- id (UUID)

\- name

\- invite\_code

\- created\_at



\### workspace\_members

\- id (UUID)

\- workspace\_id

\- user\_id

\- role

\- joined\_at



\### tasks

\- id (UUID)

\- workspace\_id

\- title

\- description

\- status

\- priority

\- due\_date

\- assigned\_to

\- created\_by

\- created\_at

\- updated\_at



\### notes

\- id (UUID)

\- workspace\_id

\- title

\- content

\- created\_by

\- created\_at

\- updated\_at



\### bucket\_list

\- id (UUID)

\- workspace\_id

\- title

\- description

\- category

\- is\_completed

\- created\_by

\- completed\_at

\- created\_at



Add appropriate foreign keys, indexes, constraints, and RLS policies.



\## 7. User Experience



\- Add task functionality should be accessible through a quick-add button.

\- Use modal dialogs or lightweight forms for creating and editing items.

\- Show confirmation before destructive actions.

\- Display loading states.

\- Display empty states when there is no data.

\- Provide success and error feedback.

\- Update data immediately after user actions where appropriate.

\- Ensure both users see the latest shared data after changes.



\## 8. Navigation



Desktop:

\- Compact left sidebar.

\- Main content area.

\- Clear navigation labels and icons.



Mobile:

\- Responsive layout.

\- Compact header.

\- Bottom navigation bar.

\- Forms and cards should fit mobile screens.



Navigation:

\- Home

\- Tasks

\- Notes

\- Bucket List

\- Settings



\## 9. Development Instructions



Build the project incrementally.



Phase 1:

\- Initialize the Vite project.

\- Create the design system.

\- Implement responsive layouts.

\- Build all pages using realistic mock data.



Phase 2:

\- Configure Supabase.

\- Implement authentication.

\- Create database schema.

\- Implement workspace creation and invitation.



Phase 3:

\- Connect all CRUD operations.

\- Implement workspace-based data access.

\- Implement RLS policies.

\- Add loading, error, and empty states.



Phase 4:

\- Test the application on mobile and desktop.

\- Verify both users can access the same workspace.

\- Verify users cannot access other workspaces.

\- Fix errors and improve performance.



\## 10. Important Constraints



\- Do not over-engineer the application.

\- Do not implement chat, file uploads, calendar integrations, or complex document editors.

\- Do not create unnecessary features outside the MVP.

\- Prioritize functional features over visual complexity.

\- Keep the application lightweight and easy to deploy.

\- Never leave important buttons as non-functional placeholders.

\- Provide a clear README.md containing setup and deployment instructions.

\- Include a .env.example file.

\- Provide the complete SQL schema and RLS policies.



\## Final Goal



Deliver a working, deployable MVP of Little Space.



The application should feel like a small, private digital home for two people — a place where they can organize their plans, remember little things, and accomplish things together.



Make it beautiful, simple, and genuinely useful.

