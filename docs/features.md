# Nightreel: Product Features

A high-level view of the features planned for v1.0 of the app (working name **Nightreel**, repo `netflix-clone`), drawn from `spec.md`.

---

## 1. Hero Banner

**Description:** A large featured title at the top of the home page that gives visitors an immediate, cinematic first impression. The featured title is picked at random each visit.

**User flow**

1. The user opens the home page.
2. A featured title appears with its backdrop image, name, and short overview.
3. The user can choose **Play** to watch the trailer, or **My List** to save the title.
4. The user scrolls down to continue browsing.

**UI overview**

- Full-width backdrop image with a dark gradient so text stays readable.
- Title and overview text on the left.
- Two buttons: **Play** and **My List**.

---

## 2. Browse Content Rows

**Description:** Themed, horizontally scrolling rows of movies and shows that make up the home page: Netflix Originals, Trending, Top Rated, Action, Comedy, Horror, Romance, and Documentaries.

**User flow**

1. The user scrolls down the home page.
2. Each row shows a labelled set of title cards.
3. The user scrolls a row sideways to see more titles.
4. The user selects any title card to open its details.

**UI overview**

- A heading above each row.
- Poster cards in a single scrollable line, with a gentle zoom on hover.
- Smooth, snapping horizontal scrolling that works with touch.

---

## 3. Row Navigation (Arrows and Keyboard)

**Description:** Easier ways to move through a row without dragging or swiping: on-screen scroll arrows and keyboard control.

**User flow**

1. The user moves the pointer over a row.
2. Left and right arrows appear at the row's edges.
3. The user selects an arrow to move the row along, or uses the keyboard to move between titles.

**UI overview**

- Arrow buttons at each end of a row.
- A visible focus outline on the card currently selected by keyboard.

---

## 4. Title Details

**Description:** A detailed view of a single movie or show, including its trailer, so the user can decide whether to watch it.

**User flow**

1. The user selects a title card (or the banner's **Play** button).
2. The details view opens.
3. The user reads the information and can watch the trailer.
4. The user can add or remove the title from My List.
5. The user closes the view and returns to where they were browsing.

**UI overview**

- Large backdrop image.
- Title, overview, rating, release year, and genres.
- A short list of main cast members.
- An embedded trailer player.
- A **My List** button and a close control.

---

## 5. Search

**Description:** Lets users find a movie or show by typing its name.

**User flow**

1. The user opens search.
2. The user types a title.
3. Results update shortly after they pause typing.
4. The user selects a result to open its details.

**UI overview**

- A search field.
- A grid of matching title cards.
- A clear message when nothing matches.

---

## 6. Account: Register, Log In, Log Out

**Description:** Standard accounts so users can keep a personal My List.

**User flow**

1. The user chooses to register and enters their details, or chooses to log in with an existing account.
2. After signing in, they are taken back to browsing with their account active.
3. To leave, the user chooses to log out.

**UI overview**

- Simple register and log-in forms.
- Clear error messages for problems such as a wrong password.
- Log-out available from the navigation bar once signed in.

---

## 7. Continue as Guest

**Description:** A one-click way to try the app's account features without signing up. Intended mainly for recruiters and reviewers. Guest accounts expire automatically after 7 days.

**User flow**

1. The user lands on the log-in or register screen.
2. The user selects **Continue as guest**.
3. A temporary account is created and they are signed in immediately.
4. They can use My List like any other user until the guest account expires.

**UI overview**

- A clearly visible **Continue as guest** button beside the normal sign-in options.
- A short note that guest accounts are temporary.

---

## 8. My List

**Description:** A personal list of saved titles that stays with the user's account.

**User flow**

1. While browsing, the user selects **My List** on a title (from the banner or the details view).
2. The title is saved to their list.
3. The user opens My List from the navigation bar to see everything they saved.
4. The user removes a title from the list whenever they like.

**UI overview**

- **My List** buttons that show whether a title is already saved.
- A My List page showing saved titles as a grid.
- A friendly empty state when nothing has been saved yet.
- Brief confirmation messages when a title is added or removed.

---

## 9. Navigation Bar

**Description:** A bar at the top of every page for moving around the app and managing the account.

**User flow**

1. The user uses the bar to go to the home page, search, or My List.
2. The user uses it to log in, log out, or continue as guest.
3. As the user scrolls, the bar changes from see-through to solid so it stays readable over content.

**UI overview**

- App wordmark and main navigation links.
- Account actions on the right.
- Transparent at the top of the page, solid once scrolled.

---

## 10. Loading, Empty, and Error States

**Description:** Every place that loads content shows clear feedback instead of a blank screen, so the app always feels responsive and trustworthy.

**User flow**

1. While content loads, the user sees placeholder shapes where content will appear.
2. If there is nothing to show (for example, an empty My List), the user sees a helpful message.
3. If something goes wrong, the user sees an error message with a **Retry** option and can try again.

**UI overview**

- Placeholder skeletons shaped like cards, rows, and the banner.
- Friendly empty-state messages.
- Error messages with a retry button.

---

## 11. Responsive Layout

**Description:** The app works well on phones, tablets, and desktops.

**User flow**

1. The user opens the app on any device.
2. The layout adjusts to the screen size.
3. On touch devices, the user swipes rows sideways; on desktop, they use the mouse or keyboard.

**UI overview**

- Layouts that adapt across mobile, tablet, and desktop widths.
- Touch-friendly row scrolling and buttons.

---

## 12. Accessible Experience

**Description:** The app can be used with a keyboard and assistive technology, and respects user comfort settings.

**User flow**

1. The user navigates using the keyboard alone: moving between rows, opening a title, and closing the details view with the Escape key.
2. Screen readers announce meaningful descriptions for titles and images.
3. Users who prefer less motion see reduced animation.

**UI overview**

- Clear focus outlines.
- The details view keeps keyboard focus inside it until it is closed.
- Readable text contrast over images.
- Descriptive text for every title image.

---

## Not in v1.0

These were considered in the spec but deliberately deferred to a later version: continue-watching history and a genre/category browsing page.
