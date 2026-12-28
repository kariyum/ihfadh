import type { Attachment } from 'svelte/attachments';

export type MenuPlacement = 'above' | 'below';

export interface MenuPositionInput {
	anchorX: number;
	anchorY: number;
	menuWidth: number;
	menuHeight: number;
	viewportWidth: number;
	viewportHeight: number;
	edgeMargin?: number;
	topMargin?: number;
	bottomMargin?: number;
	anchorGap?: number;
}

export interface MenuPosition {
	left: number;
	top: number;
	placement: MenuPlacement;
}

export interface PlaceMenuOptions {
	anchorX: number;
	anchorY: number;
	edgeMargin?: number;
	topMargin?: number;
	bottomMargin?: number;
	anchorGap?: number;
}

const DEFAULT_EDGE_MARGIN = 12;
const DEFAULT_TOP_MARGIN = 60;
const DEFAULT_BOTTOM_MARGIN = 88;
const DEFAULT_ANCHOR_GAP = 14;

function computeMenuPosition({
	anchorX,
	anchorY,
	menuWidth,
	menuHeight,
	viewportWidth,
	viewportHeight,
	edgeMargin = DEFAULT_EDGE_MARGIN,
	topMargin = DEFAULT_TOP_MARGIN,
	bottomMargin = DEFAULT_BOTTOM_MARGIN,
	anchorGap = DEFAULT_ANCHOR_GAP
}: MenuPositionInput): MenuPosition {
	const maxLeft = Math.max(edgeMargin, viewportWidth - menuWidth - edgeMargin);
	const left = Math.min(Math.max(anchorX - menuWidth / 2, edgeMargin), maxLeft);

	const aboveTop = anchorY - menuHeight - anchorGap;
	const belowTop = anchorY + anchorGap;
	const fitsAbove = aboveTop >= topMargin;
	const placement: MenuPlacement = fitsAbove ? 'above' : 'below';
	const preferredTop = fitsAbove ? aboveTop : belowTop;

	const maxTop = Math.max(topMargin, viewportHeight - menuHeight - bottomMargin);
	const top = Math.min(Math.max(preferredTop, topMargin), maxTop);

	return { left, top, placement };
}

export function placeMenu(options: PlaceMenuOptions): Attachment<HTMLElement> {
	return (node) => {
		const update = () => {
			const { left, top, placement } = computeMenuPosition({
				anchorX: options.anchorX,
				anchorY: options.anchorY,
				menuWidth: node.offsetWidth,
				menuHeight: node.offsetHeight,
				viewportWidth: window.innerWidth,
				viewportHeight: window.innerHeight,
				edgeMargin: options.edgeMargin,
				topMargin: options.topMargin,
				bottomMargin: options.bottomMargin,
				anchorGap: options.anchorGap
			});
			node.style.left = `${left}px`;
			node.style.top = `${top}px`;
			node.dataset.placement = placement;
		};

		update();
		window.addEventListener('resize', update);

		let observer: ResizeObserver | undefined;
		if (typeof ResizeObserver !== 'undefined') {
			observer = new ResizeObserver(update);
			observer.observe(node);
		}

		return () => {
			window.removeEventListener('resize', update);
			observer?.disconnect();
		};
	};
}
