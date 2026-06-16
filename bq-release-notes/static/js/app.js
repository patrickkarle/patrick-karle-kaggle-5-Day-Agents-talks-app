document.addEventListener('DOMContentLoaded', () => {
    // State management
    let releaseNotes = [];
    let parsedUpdates = [];
    let selectedUpdate = null;
    let userHasEdited = false;

    // DOM Elements
    const refreshBtn = document.getElementById('refresh-btn');
    const refreshSpinner = document.getElementById('refresh-spinner');
    const feedContainer = document.getElementById('feed-container');
    const updateCount = document.getElementById('update-count');
    const fallbackBadge = document.getElementById('fallback-badge');
    const fallbackBanner = document.getElementById('fallback-banner');
    const retryFetchBtn = document.getElementById('retry-fetch-btn');

    // Composer Elements
    const composerCard = document.getElementById('tweet-composer-card');
    const composerEmptyState = document.getElementById('composer-empty-state');
    const composerActiveState = document.getElementById('composer-active-state');
    const selectedTypeBadge = document.getElementById('selected-type-badge');
    const selectedDate = document.getElementById('selected-date');
    const tweetTextarea = document.getElementById('tweet-text');
    const tweetPreviewText = document.getElementById('tweet-preview-text');
    const charCounter = document.getElementById('char-counter');
    const includeHashtagsCheckbox = document.getElementById('include-hashtags');
    const includeLinkCheckbox = document.getElementById('include-link');
    const copyBtn = document.getElementById('copy-btn');
    const tweetBtn = document.getElementById('tweet-btn');

    // ==========================================================================
    // INITIALIZATION & FEED FETCHING
    // ==========================================================================
    
    // Fetch release notes on startup
    fetchReleaseNotes();

    // Event Listeners
    refreshBtn.addEventListener('click', fetchReleaseNotes);
    retryFetchBtn.addEventListener('click', fetchReleaseNotes);
    
    // Checkbox and Textarea listeners for Tweet Composer
    includeHashtagsCheckbox.addEventListener('change', () => {
        if (!userHasEdited) {
            generateDefaultTweet();
        } else {
            adjustTweetMetadata();
        }
    });

    includeLinkCheckbox.addEventListener('change', () => {
        if (!userHasEdited) {
            generateDefaultTweet();
        } else {
            adjustTweetMetadata();
        }
    });

    tweetTextarea.addEventListener('input', (e) => {
        userHasEdited = true;
        updateTweetPreview(e.target.value);
    });

    // Copy to Clipboard
    copyBtn.addEventListener('click', copyTweetToClipboard);

    // Tweet on X
    tweetBtn.addEventListener('click', openTwitterIntent);

    // ==========================================================================
    // CORE FUNCTIONS
    // ==========================================================================

    async function fetchReleaseNotes() {
        // Show loading state
        refreshSpinner.classList.add('fa-spin-custom');
        refreshBtn.disabled = true;
        updateCount.textContent = 'Updating...';
        showSkeletonLoader();
        
        try {
            const response = await fetch('/api/release-notes');
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            const data = await response.json();
            
            releaseNotes = data.entries || [];
            
            // Show/hide fallback offline warning
            if (data.is_fallback) {
                fallbackBadge.classList.remove('hidden');
                fallbackBanner.classList.remove('hidden');
            } else {
                fallbackBadge.classList.add('hidden');
                fallbackBanner.classList.add('hidden');
            }

            processReleaseNotes();
            renderReleaseNotes();
            
        } catch (error) {
            console.error('Failed to fetch release notes:', error);
            renderErrorState(error.message);
        } finally {
            refreshSpinner.classList.remove('fa-spin-custom');
            refreshBtn.disabled = false;
        }
    }

    // Parse feed entries into individual update objects
    function processReleaseNotes() {
        parsedUpdates = [];
        const parser = new DOMParser();

        releaseNotes.forEach((entry, entryIndex) => {
            const dateStr = entry.title; // e.g. "June 15, 2026"
            const link = entry.link;
            const doc = parser.parseFromString(entry.content_html, 'text/html');
            
            let currentType = 'General';
            let currentContentHtml = '';
            
            const children = Array.from(doc.body.children);
            
            if (children.length === 0) {
                // If content is plain text
                parsedUpdates.push({
                    id: `update-${entryIndex}-0`,
                    date: dateStr,
                    type: 'General',
                    html: `<p>${entry.content_html}</p>`,
                    text: stripHtml(entry.content_html),
                    link: link
                });
                return;
            }

            let updateSubId = 0;

            children.forEach((child) => {
                if (child.tagName === 'H3') {
                    // Save previous update before starting new one
                    if (currentContentHtml.trim()) {
                        parsedUpdates.push({
                            id: `update-${entryIndex}-${updateSubId++}`,
                            date: dateStr,
                            type: currentType,
                            html: currentContentHtml,
                            text: stripHtml(currentContentHtml),
                            link: link
                        });
                    }
                    currentType = child.textContent.trim();
                    currentContentHtml = '';
                } else {
                    currentContentHtml += child.outerHTML;
                }
            });

            // Save the last collected update
            if (currentContentHtml.trim()) {
                parsedUpdates.push({
                    id: `update-${entryIndex}-${updateSubId}`,
                    date: dateStr,
                    type: currentType,
                    html: currentContentHtml,
                    text: stripHtml(currentContentHtml),
                    link: link
                });
            }
        });

        updateCount.textContent = `${parsedUpdates.length} updates`;
    }

    // Group and render release updates by date
    function renderReleaseNotes() {
        feedContainer.innerHTML = '';

        if (parsedUpdates.length === 0) {
            feedContainer.innerHTML = `
                <div class="composer-empty-state">
                    <div class="empty-icon"><i class="fa-solid fa-folder-open"></i></div>
                    <h3>No Updates Found</h3>
                    <p>There are no release notes to display at this time.</p>
                </div>
            `;
            return;
        }

        // Group by date
        const groups = {};
        parsedUpdates.forEach(update => {
            if (!groups[update.date]) {
                groups[update.date] = [];
            }
            groups[update.date].push(update);
        });

        // Render groups
        for (const date in groups) {
            const dayGroupDiv = document.createElement('div');
            dayGroupDiv.className = 'feed-day-group';

            // Day header
            const dayHeader = document.createElement('div');
            dayHeader.className = 'day-header';
            dayHeader.innerHTML = `<i class="fa-regular fa-calendar"></i> ${date}`;
            dayGroupDiv.appendChild(dayHeader);

            // Cards for that day
            groups[date].forEach(update => {
                const card = document.createElement('div');
                card.className = 'update-card';
                card.setAttribute('data-id', update.id);
                if (selectedUpdate && selectedUpdate.id === update.id) {
                    card.classList.add('active');
                }

                const badgeClass = `badge-${update.type.toLowerCase()}`;
                
                card.innerHTML = `
                    <div class="card-selector">
                        <div class="custom-radio"></div>
                    </div>
                    <div class="card-content-wrapper">
                        <div class="card-meta-row">
                            <span class="badge ${badgeClass}">${update.type}</span>
                            <a href="${update.link}" target="_blank" class="card-link" title="Open official release notes page">
                                <i class="fa-solid fa-arrow-up-right-from-square"></i>
                            </a>
                        </div>
                        <div class="update-body-html">${update.html}</div>
                    </div>
                `;

                // Card Click Listener
                card.addEventListener('click', (e) => {
                    // Prevent trigger if they click an anchor inside the body
                    if (e.target.tagName === 'A' || e.target.closest('a')) {
                        return;
                    }
                    selectUpdate(update);
                });

                dayGroupDiv.appendChild(card);
            });

            feedContainer.appendChild(dayGroupDiv);
        }
    }

    // Select an update to draft a Tweet
    function selectUpdate(update) {
        // Toggle active card
        document.querySelectorAll('.update-card').forEach(card => {
            card.classList.remove('active');
        });

        const activeCard = document.querySelector(`.update-card[data-id="${update.id}"]`);
        if (activeCard) {
            activeCard.classList.add('active');
        }

        selectedUpdate = update;
        userHasEdited = false;

        // Show composer
        composerCard.classList.remove('empty-state');
        composerEmptyState.classList.add('hidden');
        composerActiveState.classList.remove('hidden');

        // Setup badge & metadata
        selectedTypeBadge.textContent = update.type;
        selectedTypeBadge.className = `badge badge-${update.type.toLowerCase()}`;
        selectedDate.textContent = update.date;

        // Reset check boxes
        includeHashtagsCheckbox.checked = true;
        includeLinkCheckbox.checked = true;

        // Generate Tweet Text
        generateDefaultTweet();
    }

    // Auto-generate standard tweet layout
    function generateDefaultTweet() {
        if (!selectedUpdate) return;

        let header = `🚀 BigQuery ${selectedUpdate.type} (${selectedUpdate.date}):\n\n`;
        let footer = '';

        if (includeLinkCheckbox.checked && selectedUpdate.link) {
            footer += `\n\nDetails: ${selectedUpdate.link}`;
        }

        if (includeHashtagsCheckbox.checked) {
            footer += `\n\n#BigQuery #GCP #GoogleCloud`;
        }

        // Calculate maximum space left for the main description
        const currentLengthWithoutBody = header.length + footer.length;
        let maxBodyLength = 280 - currentLengthWithoutBody;

        let body = selectedUpdate.text.trim();
        // Replace multiple newlines or spaces with single space for tweet compactness
        body = body.replace(/\s+/g, ' ');

        if (body.length > maxBodyLength) {
            body = body.substring(0, maxBodyLength - 3) + '...';
        }

        const tweetContent = `${header}${body}${footer}`;
        
        tweetTextarea.value = tweetContent;
        updateTweetPreview(tweetContent);
    }

    // Adjust hashtags or links on user-edited tweet
    function adjustTweetMetadata() {
        if (!selectedUpdate) return;
        
        // If user already edited, we shouldn't wipe their text completely.
        // Let's grab their current text, strip the old hashtags/links if present,
        // and append the new selection.
        let text = tweetTextarea.value;
        
        // Strip hashtags if any
        const hashtagStr = '#BigQuery #GCP #GoogleCloud';
        text = text.replace(new RegExp(`\\s*${hashtagStr}`, 'g'), '');
        
        // Strip link if any
        if (selectedUpdate.link) {
            text = text.replace(new RegExp(`\\s*Details:\\s*${selectedUpdate.link}`, 'g'), '');
            // general fallbacks
            text = text.replace(new RegExp(`\\s*${selectedUpdate.link}`, 'g'), '');
        }

        // Clean trailing spaces
        text = text.trim();

        // Add back based on toggles
        if (includeLinkCheckbox.checked && selectedUpdate.link) {
            text += `\n\nDetails: ${selectedUpdate.link}`;
        }
        if (includeHashtagsCheckbox.checked) {
            text += `\n\n#BigQuery #GCP #GoogleCloud`;
        }

        tweetTextarea.value = text;
        updateTweetPreview(text);
    }

    // Update Live Preview and character count
    function updateTweetPreview(text) {
        // Format preview (simple regex to highlight links & hashtags in blue)
        let formattedText = text
            .replace(/(https?:\/\/[^\s]+)/g, '<a href="$1" target="_blank">$1</a>')
            .replace(/(#[a-zA-Z0-9_]+)/g, '<span style="color: #1d9bf0;">$1</span>');

        tweetPreviewText.innerHTML = formattedText || 'Drafting tweet...';
        
        // Character counter
        const charLen = text.length;
        charCounter.textContent = `${charLen} / 280`;

        // Style warnings
        charCounter.className = 'char-counter';
        if (charLen > 280) {
            charCounter.classList.add('danger');
            tweetBtn.disabled = true;
        } else {
            tweetBtn.disabled = false;
            if (charLen >= 250) {
                charCounter.classList.add('warning');
            }
        }
    }

    // Copy to clipboard with success UI states
    async function copyTweetToClipboard() {
        const text = tweetTextarea.value;
        if (!text) return;

        try {
            await navigator.clipboard.writeText(text);
            
            // Success UI feedback
            const originalHTML = copyBtn.innerHTML;
            copyBtn.innerHTML = `<i class="fa-solid fa-check" style="color: var(--color-success)"></i> Copied!`;
            copyBtn.classList.add('btn-secondary');
            
            setTimeout(() => {
                copyBtn.innerHTML = originalHTML;
            }, 2000);
        } catch (err) {
            console.error('Failed to copy text: ', err);
            alert('Failed to copy to clipboard. Please select the text and copy manually.');
        }
    }

    // Open twitter tweet intent
    function openTwitterIntent() {
        const text = tweetTextarea.value;
        if (!text || text.length > 280) return;

        const twitterUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`;
        window.open(twitterUrl, '_blank', 'noopener,noreferrer');
    }

    // Show skeleton loaders in feed container
    function showSkeletonLoader() {
        feedContainer.innerHTML = `
            <div class="skeleton-entry">
                <div class="skeleton-date"></div>
                <div class="skeleton-card"></div>
                <div class="skeleton-card"></div>
            </div>
            <div class="skeleton-entry">
                <div class="skeleton-date"></div>
                <div class="skeleton-card"></div>
            </div>
        `;
    }

    // Render error state inside feed container
    function renderErrorState(message) {
        feedContainer.innerHTML = `
            <div class="composer-empty-state">
                <div class="empty-icon" style="color: var(--color-danger); background: rgba(239,68,68,0.05);">
                    <i class="fa-solid fa-circle-exclamation"></i>
                </div>
                <h3>Failed to load Feed</h3>
                <p>${message || 'An unexpected error occurred while fetching the release notes.'}</p>
                <button id="retry-error-btn" class="btn btn-secondary" style="margin-top: 10px;">
                    <i class="fa-solid fa-rotate-right"></i> Retry
                </button>
            </div>
        `;
        document.getElementById('retry-error-btn').addEventListener('click', fetchReleaseNotes);
        updateCount.textContent = 'Error';
    }

    // Helper: strip HTML to get raw text
    function stripHtml(html) {
        const tmp = document.createElement("DIV");
        tmp.innerHTML = html;
        return tmp.textContent || tmp.innerText || "";
    }
});
