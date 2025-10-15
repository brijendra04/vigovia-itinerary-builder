import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

/**
 * Generate a PDF from a DOM element, element id, or React ref.
 *
 * @param {HTMLElement|string|object} target - DOM element, element id string, or ref ({ current })
 * @param {Object} [options]
 * @param {string} [options.fileName='document.pdf'] - output filename
 * @param {number} [options.scale=2] - html2canvas scale for better quality
 * @param {'portrait'|'landscape'} [options.orientation] - force orientation
 * @returns {Promise<void>}
 */
export default async function generatePDF(target, options = {}) {
	const { fileName = 'document.pdf', scale = 2, orientation } = options;

	const el = resolveElement(target);
	if (!el) {
		throw new Error('Target element not found for PDF generation');
	}

	const canvas = await html2canvas(el, {
		scale,
		useCORS: true,
		allowTaint: true,
		logging: false,
	});

	const imgData = canvas.toDataURL('image/png');

	const pxToPt = (px) => (px * 72) / 96; 

	const imgWidthPx = canvas.width;
	const imgHeightPx = canvas.height;

	const autoOrientation = imgWidthPx > imgHeightPx ? 'landscape' : 'portrait';
	const pdfOrientation = orientation || autoOrientation;

	const pdf = new jsPDF({ unit: 'pt', format: 'a4', orientation: pdfOrientation });

	const pageWidth = pdf.internal.pageSize.getWidth();
	const pageHeight = pdf.internal.pageSize.getHeight();

	const imgProps = pdf.getImageProperties(imgData);
	const imgRatio = imgProps.width / imgProps.height;

	let renderedImgWidth = pageWidth;
	let renderedImgHeight = renderedImgWidth / imgRatio;

	if (renderedImgHeight > pageHeight) {
		renderedImgHeight = pageHeight;
		renderedImgWidth = renderedImgHeight * imgRatio;
	}

	let heightLeft = (imgProps.height * (renderedImgWidth / imgProps.width));

	pdf.addImage(imgData, 'PNG', 0, 0, renderedImgWidth, renderedImgHeight);
	heightLeft -= pageHeight;

	
	let position = -pageHeight;
	while (heightLeft > -0.1) {
		pdf.addPage();
		pdf.addImage(imgData, 'PNG', 0, position, renderedImgWidth, renderedImgHeight);
		position -= pageHeight;
		heightLeft -= pageHeight;
	}

	pdf.save(fileName);
}

function resolveElement(target) {
	if (!target) return null;
	if (typeof target === 'string') {
		return document.getElementById(target) || document.querySelector(target);
	}
	if (target instanceof HTMLElement) return target;
	if (typeof target === 'object' && target.current) return target.current;
	return null;
}

