/**
 * Сбалансированная раскладка карточек.
 * Распределяет карточки по строкам максимально равномерно, чтобы
 * в последней строке не оставалось 1–2 карточек-«сирот».
 */

class CardGrid {
    constructor(selector = '.cards-grid') {
        this.grids = Array.from(document.querySelectorAll(selector));
        this.layouts = new Map();
        this.resizeObserver = null;
        this.frameId = null;

        this.handleResize = () => this.scheduleUpdate();
    }

    init() {
        if (!this.grids.length) return;

        this.grids.forEach(grid => {
            const cards = Array.from(grid.querySelectorAll(':scope > .card'));
            this.layouts.set(grid, {
                cards,
                signature: '',
                lastWidth: null
            });
        });

        this.update();

        if ('ResizeObserver' in window) {
            this.resizeObserver = new ResizeObserver(this.handleResize);
            this.grids.forEach(grid => this.resizeObserver.observe(grid));
        } else {
            window.addEventListener('resize', this.handleResize);
        }
    }

    destroy() {
        if (this.resizeObserver) {
            this.resizeObserver.disconnect();
            this.resizeObserver = null;
        } else {
            window.removeEventListener('resize', this.handleResize);
        }

        if (this.frameId) {
            cancelAnimationFrame(this.frameId);
            this.frameId = null;
        }
    }

    scheduleUpdate() {
        if (this.frameId) return;

        this.frameId = requestAnimationFrame(() => {
            this.frameId = null;
            this.update();
        });
    }

    update() {
        this.grids.forEach(grid => {
            const layout = this.layouts.get(grid);
            if (!layout || !layout.cards.length) return;

            const width = grid.clientWidth;
            if (width <= 0 || width === layout.lastWidth) return;
            layout.lastWidth = width;

            const maxCols = this.getMaxCols(grid);
            const sizes = this.distribute(layout.cards.length, maxCols);
            this.applyLayout(grid, layout, sizes);
        });
    }

    getMaxCols(grid) {
        const styles = getComputedStyle(grid);
        const cardSize = parseFloat(styles.getPropertyValue('--card-size')) || 90;
        const gap = parseFloat(styles.getPropertyValue('--card-gap')) || 20;
        return Math.max(1, Math.floor((grid.clientWidth + gap) / (cardSize + gap)));
    }

    /**
     * Делит count карточек на минимальное количество строк (не больше maxCols
     * в строке) так, чтобы количество карточек в строках отличалось не более чем на 1.
     */
    distribute(count, maxCols) {
        const rows = Math.ceil(count / maxCols);
        const base = Math.floor(count / rows);
        const extra = count % rows;

        return Array.from({ length: rows }, (_, i) => base + (i < extra ? 1 : 0));
    }

    applyLayout(grid, layout, sizes) {
        const signature = sizes.join('-');
        if (layout.signature === signature) return;
        layout.signature = signature;

        // Если всё помещается в одну строку — можно оставить обычный flex
        if (sizes.length === 1) {
            grid.classList.remove('balanced');
            grid.replaceChildren(...layout.cards);
            return;
        }

        const fragment = document.createDocumentFragment();
        let index = 0;

        sizes.forEach(size => {
            const row = document.createElement('div');
            row.className = 'cards-row';

            for (let i = 0; i < size; i++) {
                row.appendChild(layout.cards[index++]);
            }

            fragment.appendChild(row);
        });

        grid.classList.add('balanced');
        grid.replaceChildren(fragment);
    }
}

export default CardGrid;
