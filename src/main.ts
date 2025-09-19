const SAMPLE_WIDTH = 4;
const SAMPLE_HEIGHT = 6;
const ASCII_MAP = '@%8&WM#*oahkbdpqwmZO0QLCJUYXzcvunxrjft/\\|()1{}?-_+~<>i! lI;:,"^. \' `';

// Apparently eye accurate
// const calcBrightness = (r: number, g: number, b: number): number => {
//     let rr = r / 255;
//     let gg = g / 255;
//     let bb = b / 255;
//
//     rr = rr <= 0.04045 ? rr / 12.92 : Math.pow((rr + 0.055) / 1.055, 2.4);
//     gg = gg <= 0.04045 ? gg / 12.92 : Math.pow((gg + 0.055) / 1.055, 2.4);
//     bb = bb <= 0.04045 ? bb / 12.92 : Math.pow((bb + 0.055) / 1.055, 2.4);
//
//     return 0.2126 * rr + 0.7152 * gg + 0.0722 * bb;
// };

const calcBrightness = (r: number, g: number, b: number): number => {
    return (r + g + b) / (255 * 3);
};

const getAsciiChar = (brightness: number): string => {
    const idx = Math.floor(brightness * ASCII_MAP.length);
    return ASCII_MAP[idx] ?? ' ';
};

const getColorValue = (color: string): string => {
    return window.getComputedStyle(document.body).getPropertyValue(color);
};

(async () => {
    let rowWidth = 0;
    const video = document.createElement('video');
    video.autoplay = true;
    video.playsInline = true;
    document.body.appendChild(video);

    const canvas = document.createElement('canvas');
    document.body.appendChild(canvas);

    const ctx = canvas.getContext('2d');
    if (!ctx) {
        return;
    }

    const animate = () => {
        ctx.fillStyle = getColorValue('--fill-color');
        ctx.drawImage(video, 0, 0);
        const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        for (let i = 0; i < data.length; i += 4 * SAMPLE_WIDTH) {
            const brResults = [];
            const y = Math.floor(i / rowWidth);
            const x = i - y * rowWidth; // 1px = 4el
            for (let x_pixel = 0; x_pixel < SAMPLE_WIDTH; x_pixel++) {
                for (let y_pixel = 0; y_pixel < SAMPLE_HEIGHT; y_pixel++) {
                    const idx = (y + y_pixel) * rowWidth + x + x_pixel * 4;
                    brResults.push(calcBrightness(data[idx]!, data[idx + 1]!, data[idx + 2]!));
                }
            }
            const brightness = brResults.reduce((sum, b) => sum + b, 0) / brResults.length;
            const char = getAsciiChar(brightness);
            ctx.fillText(char, x / 4, y, SAMPLE_WIDTH);

            // quick hack to fill the whole canvas
            if (y + SAMPLE_HEIGHT >= canvas.height) {
                ctx.fillText(char, x / 4, y + SAMPLE_HEIGHT, SAMPLE_WIDTH);
            }

            if ((x + SAMPLE_WIDTH * 4) % rowWidth === 0) {
                i += (SAMPLE_HEIGHT - 1) * rowWidth;
            }
        }

        requestAnimationFrame(animate);
    };

    video.addEventListener('loadedmetadata', () => {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        ctx.font = 'normal 8px sans-serif';
        rowWidth = canvas.width * 4;
    });
    video.addEventListener('play', () => requestAnimationFrame(animate));

    try {
        video.srcObject = await navigator.mediaDevices.getUserMedia({ video: { width: 1280, height: 720 } });
    } catch (e) {
        console.error(e);
    }
})();

(() => {
    const createColorInput = (labelText: string, cssVar: string, defaultValue: string) => {
        const label = document.createElement('label');
        label.textContent = labelText;
        const input = document.createElement('input');
        input.type = 'color';
        input.value = defaultValue;
        input.addEventListener('input', () => {
            document.documentElement.style.setProperty(cssVar, input.value);
            localStorage.setItem(cssVar, input.value);
        });
        label.appendChild(input);
        return label;
    };

    const colors = {
        fillColor: localStorage.getItem('--fill-color') || getColorValue('--fill-color') || '#000000',
        backgroundColor: localStorage.getItem('--background-color') || getColorValue('--background-color') || '#ffffff',
    };

    const controlsDiv = document.createElement('div');
    const fillColorInput = createColorInput('Fill Color', '--fill-color', colors.fillColor);
    const bgColorInput = createColorInput('Background Color', '--background-color', colors.backgroundColor);

    controlsDiv.appendChild(fillColorInput);
    controlsDiv.appendChild(bgColorInput);
    document.body.appendChild(controlsDiv);

    // Set initial colors
    document.documentElement.style.setProperty('--fill-color', fillColorInput.querySelector('input')!.value);
    document.documentElement.style.setProperty('--background-color', bgColorInput.querySelector('input')!.value);
})();
