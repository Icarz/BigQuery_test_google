document.addEventListener('DOMContentLoaded', () => {
    // State variables
    let allNotes = [];
    let filteredNotes = [];
    let activeTypeFilter = 'all';
    let activeSort = 'newest';
    let activeSearch = '';
    let selectedNote = null;

    // DOM Elements
    const btnRefresh = document.getElementById('btn-refresh');
    const refreshSpinner = document.getElementById('refresh-spinner');
    const lastUpdatedTime = document.getElementById('last-updated-time');
    
    // Stats elements
    const statTotal = document.getElementById('stat-total').querySelector('.stat-value');
    const statFeatures = document.getElementById('stat-features').querySelector('.stat-value');
    const statIssues = document.getElementById('stat-issues').querySelector('.stat-value');
    const statDeprecations = document.getElementById('stat-deprecations').querySelector('.stat-value');

    // Controls elements
    const searchInput = document.getElementById('search-input');
    const filterPillsContainer = document.getElementById('filter-pills-container');
    const sortSelect = document.getElementById('sort-select');

    // Feed elements
    const notesGrid = document.getElementById('notes-grid');
    const loadingState = document.getElementById('loading-state');
    const errorState = document.getElementById('error-state');
    const errorMessage = document.getElementById('error-message');
    const emptyState = document.getElementById('empty-state');
    const btnRetry = document.getElementById('btn-retry');

    // Modal elements
    const tweetModal = document.getElementById('tweet-modal');
    const btnCloseModal = document.getElementById('btn-close-modal');
    const btnCancelTweet = document.getElementById('btn-cancel-tweet');
    const btnSendTweet = document.getElementById('btn-send-tweet');
    const tweetTextarea = document.getElementById('tweet-textarea');
    const charCount = document.getElementById('char-count');
    const contextDate = document.getElementById('tweet-context-date');
    const contextType = document.getElementById('tweet-context-type');
    const contextText = document.getElementById('tweet-context-text');
    const hashtagButtons = document.querySelectorAll('.btn-hashtag');

    // Helper: Format relative timestamp
    function formatTime(timestamp) {
        if (!timestamp) return 'Never';
        const date = new Date(timestamp * 1000);
        return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ' ' + date.toLocaleDateString();
    }

    // Helper: Normalize types for filtering/styling
    function getNormalizedType(type) {
        const t = type.toLowerCase();
        if (t.includes('feature')) return 'feature';
        if (t.includes('issue') || t.includes('bug') || t.includes('fix')) return 'issue';
        if (t.includes('deprecation') || t.includes('warning')) return 'deprecation';
        if (t.includes('change') || t.includes('notice')) return 'change';
        return 'other';
    }

    // 1. FETCH RELEASE NOTES FROM API
    async function loadReleaseNotes(forceRefresh = false) {
        try {
            // Show loading state
            loadingState.classList.remove('hidden');
            notesGrid.classList.add('hidden');
            errorState.classList.add('hidden');
            emptyState.classList.add('hidden');
            
            if (forceRefresh) {
                refreshSpinner.classList.add('spinning');
                btnRefresh.disabled = true;
            }

            const response = await fetch(`/api/notes?refresh=${forceRefresh}`);
            const result = await response.json();

            if (forceRefresh) {
                // Keep spinning slightly for visual feedback if it was too fast
                setTimeout(() => {
                    refreshSpinner.classList.remove('spinning');
                    btnRefresh.disabled = false;
                }, 600);
            }

            if (!result.success) {
                throw new Error(result.error || 'Failed to fetch release notes.');
            }

            allNotes = result.data || [];
            lastUpdatedTime.textContent = `Updated: ${formatTime(result.timestamp)}`;
            
            // If API returned warnings (e.g. offline cache backup)
            if (result.warning) {
                console.warn(result.warning);
                lastUpdatedTime.textContent = 'Updated (Cached)';
            }

            // Update stats board using all retrieved notes
            updateDashboardStats();

            // Filter, sort, and render notes
            applyFiltersAndRender();

        } catch (error) {
            console.error('Error fetching release notes:', error);
            refreshSpinner.classList.remove('spinning');
            btnRefresh.disabled = false;
            
            errorMessage.textContent = error.message;
            errorState.classList.remove('hidden');
            loadingState.classList.add('hidden');
        }
    }

    // 2. DASHBOARD STATS MANAGEMENT
    function updateDashboardStats() {
        const total = allNotes.length;
        let features = 0;
        let issues = 0;
        let deprecations = 0;

        allNotes.forEach(note => {
            const normType = getNormalizedType(note.type);
            if (normType === 'feature') features++;
            else if (normType === 'issue') issues++;
            else if (normType === 'deprecation') deprecations++;
        });

        // Animate counting up for stats
        animateCounter(statTotal, total);
        animateCounter(statFeatures, features);
        animateCounter(statIssues, issues);
        animateCounter(statDeprecations, deprecations);
    }

    function animateCounter(element, targetValue) {
        element.textContent = targetValue;
    }

    // 3. FILTERING & SORTING PROCESS
    function applyFiltersAndRender() {
        // Apply Type Filter
        if (activeTypeFilter === 'all') {
            filteredNotes = [...allNotes];
        } else if (activeTypeFilter === 'other') {
            filteredNotes = allNotes.filter(note => {
                const type = getNormalizedType(note.type);
                return type !== 'feature' && type !== 'issue' && type !== 'deprecation';
            });
        } else {
            filteredNotes = allNotes.filter(note => getNormalizedType(note.type) === activeTypeFilter);
        }

        // Apply Search Filter (Case insensitive, check Type, Date, or Content Text)
        if (activeSearch.trim() !== '') {
            const query = activeSearch.toLowerCase().trim();
            filteredNotes = filteredNotes.filter(note => 
                note.type.toLowerCase().includes(query) ||
                note.date.toLowerCase().includes(query) ||
                note.content_text.toLowerCase().includes(query)
            );
        }

        // Apply Sorting
        filteredNotes.sort((a, b) => {
            const dateA = new Date(a.updated);
            const dateB = new Date(b.updated);
            return activeSort === 'newest' ? dateB - dateA : dateA - dateB;
        });

        // Hide loader
        loadingState.classList.add('hidden');

        // Render notes
        renderNotesList();
    }

    // 4. RENDER FEED CARDS TO GRID
    function renderNotesList() {
        notesGrid.innerHTML = '';
        
        if (filteredNotes.length === 0) {
            emptyState.classList.remove('hidden');
            notesGrid.classList.add('hidden');
            return;
        }

        emptyState.classList.add('hidden');
        notesGrid.classList.remove('hidden');

        filteredNotes.forEach((note, index) => {
            const normType = getNormalizedType(note.type);
            
            const card = document.createElement('article');
            card.className = `note-card card-${normType}`;
            card.style.animationDelay = `${index * 0.05}s`; // Staggered entrance animation
            
            // Build the card HTML structure
            card.innerHTML = `
                <div class="card-header">
                    <div class="card-meta">
                        <span class="card-date">${note.date}</span>
                        <span class="type-tag tag-${normType}">${note.type}</span>
                    </div>
                    <button class="btn-twitter-share" data-id="${note.id}" aria-label="Share this update on X">
                        <i class="fa-brands fa-x-twitter"></i>
                        <span>Tweet Update</span>
                    </button>
                </div>
                <div class="card-body">
                    ${note.content_html}
                </div>
                <div class="card-footer">
                    <a href="${note.link}" target="_blank" rel="noopener noreferrer" class="link-docs">
                        <span>Official Docs</span>
                        <i class="fa-solid fa-arrow-up-right-from-square"></i>
                    </a>
                </div>
            `;
            
            // Bind tweet button event
            const btnTweet = card.querySelector('.btn-twitter-share');
            btnTweet.addEventListener('click', (e) => {
                e.stopPropagation();
                openTweetComposer(note);
            });

            notesGrid.appendChild(card);
        });
    }

    // 5. TWEET COMPOSER & SHARING SYSTEM
    function openTweetComposer(note) {
        selectedNote = note;
        const normType = getNormalizedType(note.type);
        
        // Populate context area
        contextDate.textContent = note.date;
        contextType.textContent = note.type;
        contextType.className = `context-type tag-${normType}`;
        contextText.textContent = note.content_text;

        // Auto-generate starting Tweet text within 280 character limit
        // Template: "BigQuery Feature (June 15, 2026): '...' Read more: Link #BigQuery #GoogleCloud"
        const hashtagText = "\n\n#BigQuery #GCP";
        const linkText = `\n\nDetails: ${note.link}`;
        const prefix = `BigQuery ${note.type} (${note.date}): `;
        
        // Calculate remaining room for text content
        const overhead = prefix.length + linkText.length + hashtagText.length + 4; // quotes & space
        const maxContentLen = 280 - overhead;
        
        let quote = note.content_text;
        if (quote.length > maxContentLen) {
            quote = quote.substring(0, maxContentLen - 3) + "...";
        }
        
        const generatedTweet = `${prefix}"${quote}"${linkText}${hashtagText}`;
        
        tweetTextarea.value = generatedTweet;
        updateCharCounter();
        
        // Show modal with animation
        tweetModal.classList.add('active');
        tweetTextarea.focus();
    }

    function updateCharCounter() {
        const len = tweetTextarea.value.length;
        charCount.textContent = len;
        
        // Alert classes based on limits
        charCount.className = '';
        if (len >= 280) {
            charCount.classList.add('limit-reached');
            btnSendTweet.disabled = true;
            btnSendTweet.style.opacity = 0.5;
        } else if (len >= 260) {
            charCount.classList.add('warning');
            btnSendTweet.disabled = false;
            btnSendTweet.style.opacity = 1;
        } else {
            btnSendTweet.disabled = false;
            btnSendTweet.style.opacity = 1;
        }
    }

    function closeTweetComposer() {
        tweetModal.classList.remove('active');
        selectedNote = null;
    }

    // 6. EVENT BINDINGS
    // Refresh Button click
    btnRefresh.addEventListener('click', () => loadReleaseNotes(true));
    
    // Retry button on error click
    btnRetry.addEventListener('click', () => loadReleaseNotes(true));

    // Live search input handler (with simple debounce)
    let searchTimeout;
    searchInput.addEventListener('input', (e) => {
        clearTimeout(searchTimeout);
        searchTimeout = setTimeout(() => {
            activeSearch = e.target.value;
            applyFiltersAndRender();
        }, 150);
    });

    // Filtering Pills Selection
    filterPillsContainer.addEventListener('click', (e) => {
        if (e.target.classList.contains('filter-pill')) {
            // Remove active class from all
            document.querySelectorAll('.filter-pill').forEach(pill => pill.classList.remove('active'));
            
            // Add active class to clicked pill
            e.target.classList.add('active');
            activeTypeFilter = e.target.dataset.type;
            
            applyFiltersAndRender();
        }
    });

    // Sorting Select Change
    sortSelect.addEventListener('change', (e) => {
        activeSort = e.target.value;
        applyFiltersAndRender();
    });

    // Close Modal triggers
    btnCloseModal.addEventListener('click', closeTweetComposer);
    btnCancelTweet.addEventListener('click', closeTweetComposer);
    
    // Click outside modal card to close
    tweetModal.addEventListener('click', (e) => {
        if (e.target === tweetModal) {
            closeTweetComposer();
        }
    });

    // Realtime char counter for composer
    tweetTextarea.addEventListener('input', updateCharCounter);

    // Hashtag suggestion insertion
    hashtagButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            const hashtag = btn.dataset.hashtag;
            const currentVal = tweetTextarea.value;
            
            // Check if hashtag already in text
            if (currentVal.includes(hashtag)) return;
            
            // Insert hashtag beautifully
            if (currentVal.endsWith('\n') || currentVal.endsWith(' ')) {
                tweetTextarea.value = currentVal + hashtag;
            } else {
                tweetTextarea.value = currentVal + ' ' + hashtag;
            }
            
            updateCharCounter();
            tweetTextarea.focus();
        });
    });

    // Post to Twitter (opens Web Intent in new window)
    btnSendTweet.addEventListener('click', () => {
        const text = tweetTextarea.value;
        if (text.length > 280) return;
        
        const twitterIntentUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`;
        window.open(twitterIntentUrl, '_blank', 'noopener,noreferrer');
        closeTweetComposer();
    });

    // 7. INITIAL LAUNCH
    loadReleaseNotes(false);
});
