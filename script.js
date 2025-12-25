class MovieWatchlist {
    constructor() {
        this.movies = JSON.parse(localStorage.getItem('movieWatchlist')) || [];
        this.currentFilter = 'all';
        this.init();
    }

    init() {
        this.bindEvents();
        this.renderMovies();
        this.updateStats();
        this.updateEmptyState();
    }

    bindEvents() {
        // Add movie button
        document.getElementById('addMovieBtn').addEventListener('click', () => this.addMovie());
        
        // Enter key in input fields
        document.getElementById('movieTitle').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.addMovie();
        });
        
        document.getElementById('movieYear').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.addMovie();
        });

        // Filter buttons
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.setFilter(e.target.dataset.filter));
        });
    }

    addMovie() {
        const titleInput = document.getElementById('movieTitle');
        const yearInput = document.getElementById('movieYear');
        
        const title = titleInput.value.trim();
        const year = yearInput.value.trim();

        if (!title) {
            this.showNotification('Please enter a movie title', 'error');
            titleInput.focus();
            return;
        }

        // Check for duplicates
        if (this.movies.some(movie => movie.title.toLowerCase() === title.toLowerCase())) {
            this.showNotification('This movie is already in your list', 'warning');
            return;
        }

        const movie = {
            id: Date.now(),
            title: title,
            year: year || '',
            watched: false,
            addedDate: new Date().toISOString()
        };

        this.movies.unshift(movie);
        this.saveToStorage();
        
        // Clear inputs
        titleInput.value = '';
        yearInput.value = '';
        titleInput.focus();

        // Add with animation
        this.renderMovies();
        this.updateStats();
        this.updateEmptyState();
        
        this.showNotification('Movie added successfully!', 'success');
    }

    toggleWatched(movieId) {
        const movie = this.movies.find(m => m.id === movieId);
        if (movie) {
            movie.watched = !movie.watched;
            movie.watchedDate = movie.watched ? new Date().toISOString() : null;
            this.saveToStorage();
            this.renderMovies();
            this.updateStats();
            
            const action = movie.watched ? 'marked as watched' : 'marked as unwatched';
            this.showNotification(`"${movie.title}" ${action}`, 'success');
        }
    }

    deleteMovie(movieId) {
        const movie = this.movies.find(m => m.id === movieId);
        if (movie && confirm(`Are you sure you want to delete "${movie.title}"?`)) {
            this.movies = this.movies.filter(m => m.id !== movieId);
            this.saveToStorage();
            this.renderMovies();
            this.updateStats();
            this.updateEmptyState();
            
            this.showNotification(`"${movie.title}" deleted`, 'success');
        }
    }

    setFilter(filter) {
        this.currentFilter = filter;
        
        // Update active filter button
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        document.querySelector(`[data-filter="${filter}"]`).classList.add('active');
        
        this.renderMovies();
    }

    getFilteredMovies() {
        switch (this.currentFilter) {
            case 'watched':
                return this.movies.filter(movie => movie.watched);
            case 'to-watch':
                return this.movies.filter(movie => !movie.watched);
            default:
                return this.movies;
        }
    }

    renderMovies() {
        const grid = document.getElementById('moviesGrid');
        const filteredMovies = this.getFilteredMovies();
        
        if (filteredMovies.length === 0) {
            grid.innerHTML = '';
            this.updateEmptyState();
            return;
        }

        grid.innerHTML = filteredMovies.map(movie => this.createMovieCard(movie)).join('');
        
        // Add event listeners to new cards
        filteredMovies.forEach(movie => {
            const watchBtn = document.querySelector(`[data-movie-id="${movie.id}"][data-action="watch"]`);
            const deleteBtn = document.querySelector(`[data-movie-id="${movie.id}"][data-action="delete"]`);
            
            if (watchBtn) {
                watchBtn.addEventListener('click', () => this.toggleWatched(movie.id));
            }
            
            if (deleteBtn) {
                deleteBtn.addEventListener('click', () => this.deleteMovie(movie.id));
            }
        });

        this.updateEmptyState();
    }

    createMovieCard(movie) {
        const watchedClass = movie.watched ? 'watched' : '';
        const watchButtonText = movie.watched ? 
            '<i class="fas fa-undo"></i> Mark Unwatched' : 
            '<i class="fas fa-check"></i> Mark Watched';
        const watchButtonClass = movie.watched ? 'watched' : '';

        return `
            <div class="movie-card ${watchedClass} adding">
                <div class="movie-header">
                    <div>
                        <h3 class="movie-title">${this.escapeHtml(movie.title)}</h3>
                        ${movie.year ? `<div class="movie-year">${this.escapeHtml(movie.year)}</div>` : ''}
                    </div>
                    ${movie.watched ? '<i class="fas fa-check-circle" style="color: #48bb78; font-size: 1.5rem;"></i>' : ''}
                </div>
                
                <div class="movie-actions">
                    <button class="action-btn watch-btn ${watchButtonClass}" 
                            data-movie-id="${movie.id}" 
                            data-action="watch">
                        ${watchButtonText}
                    </button>
                    <button class="action-btn delete-btn" 
                            data-movie-id="${movie.id}" 
                            data-action="delete">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        `;
    }

    updateStats() {
        const total = this.movies.length;
        const watched = this.movies.filter(m => m.watched).length;
        const toWatch = total - watched;

        document.getElementById('totalMovies').textContent = total;
        document.getElementById('watchedMovies').textContent = watched;
        document.getElementById('toWatchMovies').textContent = toWatch;

        // Animate numbers
        this.animateNumber('totalMovies');
        this.animateNumber('watchedMovies');
        this.animateNumber('toWatchMovies');
    }

    animateNumber(elementId) {
        const element = document.getElementById(elementId);
        element.style.transform = 'scale(1.2)';
        setTimeout(() => {
            element.style.transform = 'scale(1)';
        }, 200);
    }

    updateEmptyState() {
        const emptyState = document.getElementById('emptyState');
        const grid = document.getElementById('moviesGrid');
        const filteredMovies = this.getFilteredMovies();
        
        if (filteredMovies.length === 0) {
            emptyState.classList.add('show');
            grid.style.display = 'none';
            
            // Update empty state message based on filter
            const emptyContent = emptyState.querySelector('.empty-content');
            let message = '';
            
            switch (this.currentFilter) {
                case 'watched':
                    message = this.movies.length === 0 ? 
                        '<h3>No movies yet!</h3><p>Add your first movie to get started</p>' :
                        '<h3>No watched movies!</h3><p>Mark some movies as watched to see them here</p>';
                    break;
                case 'to-watch':
                    message = this.movies.length === 0 ? 
                        '<h3>No movies yet!</h3><p>Add your first movie to get started</p>' :
                        '<h3>All caught up!</h3><p>You\'ve watched all your movies</p>';
                    break;
                default:
                    message = '<h3>No movies yet!</h3><p>Add your first movie to get started</p>';
            }
            
            emptyContent.innerHTML = `
                <i class="fas fa-popcorn"></i>
                ${message}
            `;
        } else {
            emptyState.classList.remove('show');
            grid.style.display = 'grid';
        }
    }

    showNotification(message, type = 'info') {
        // Remove existing notifications
        const existingNotification = document.querySelector('.notification');
        if (existingNotification) {
            existingNotification.remove();
        }

        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.innerHTML = `
            <div class="notification-content">
                <i class="fas fa-${this.getNotificationIcon(type)}"></i>
                <span>${message}</span>
            </div>
        `;

        // Add notification styles
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: ${this.getNotificationColor(type)};
            color: white;
            padding: 15px 20px;
            border-radius: 10px;
            box-shadow: 0 10px 30px rgba(0, 0, 0, 0.2);
            z-index: 1000;
            animation: slideInRight 0.3s ease-out;
            max-width: 300px;
        `;

        document.body.appendChild(notification);

        // Auto remove after 3 seconds
        setTimeout(() => {
            notification.style.animation = 'slideOutRight 0.3s ease-out forwards';
            setTimeout(() => notification.remove(), 300);
        }, 3000);

        // Add CSS for notification animations if not already added
        if (!document.querySelector('#notification-styles')) {
            const style = document.createElement('style');
            style.id = 'notification-styles';
            style.textContent = `
                @keyframes slideInRight {
                    from { transform: translateX(100%); opacity: 0; }
                    to { transform: translateX(0); opacity: 1; }
                }
                @keyframes slideOutRight {
                    from { transform: translateX(0); opacity: 1; }
                    to { transform: translateX(100%); opacity: 0; }
                }
                .notification-content {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                }
            `;
            document.head.appendChild(style);
        }
    }

    getNotificationIcon(type) {
        switch (type) {
            case 'success': return 'check-circle';
            case 'error': return 'exclamation-circle';
            case 'warning': return 'exclamation-triangle';
            default: return 'info-circle';
        }
    }

    getNotificationColor(type) {
        switch (type) {
            case 'success': return 'linear-gradient(135deg, #48bb78, #38a169)';
            case 'error': return 'linear-gradient(135deg, #f56565, #e53e3e)';
            case 'warning': return 'linear-gradient(135deg, #ed8936, #dd6b20)';
            default: return 'linear-gradient(135deg, #4299e1, #3182ce)';
        }
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    saveToStorage() {
        localStorage.setItem('movieWatchlist', JSON.stringify(this.movies));
    }
}

// Initialize the app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new MovieWatchlist();
});

// Add some sample data for demo (remove this in production)
document.addEventListener('DOMContentLoaded', () => {
    // Only add sample data if no movies exist
    const existingMovies = JSON.parse(localStorage.getItem('movieWatchlist'));
    if (!existingMovies || existingMovies.length === 0) {
        const sampleMovies = [
            { id: 1, title: "The Shawshank Redemption", year: "1994", watched: false, addedDate: new Date().toISOString() },
            { id: 2, title: "The Godfather", year: "1972", watched: true, addedDate: new Date().toISOString(), watchedDate: new Date().toISOString() },
            { id: 3, title: "Pulp Fiction", year: "1994", watched: false, addedDate: new Date().toISOString() },
            { id: 4, title: "The Dark Knight", year: "2008", watched: true, addedDate: new Date().toISOString(), watchedDate: new Date().toISOString() }
        ];
        localStorage.setItem('movieWatchlist', JSON.stringify(sampleMovies));
    }
});