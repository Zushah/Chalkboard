/*
 * Chalkboard v3.2.0 Fourier - Telemetry Dashboard Example
 *
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */

// Initialize the JavaScript Canvas API
const ctx = document.getElementById("canvas").getContext("2d");
canvas.width = window.innerWidth;
canvas.height = window.innerHeight;

// Initialize Chalkboard
const cb = Chalkboard;

// Setup for the graph
const marginTop = 180;
const marginBottom = 60;
const marginLeft = 80;
const marginRight = 40;
const plotWidth = canvas.width - marginLeft - marginRight;
const plotHeight = canvas.height - marginTop - marginBottom;

// Setup for the data stream, a random walk with occasional sudden jumps
const windowSize = 10;
const visiblePoints = Math.floor(plotWidth / 8);
const maxPoints = visiblePoints + windowSize;
const nextStep = () => {
    let step = (Math.random() - 0.5) * 5;
    if (Math.random() < 0.03) step *= 8;
    return step;
};
const data = [0];
for (let i = 1; i < maxPoints; i++) data.push(data[i - 1] + nextStep());

// Track the absolute number of steps for the axis labels
let globalStep = maxPoints;

// Variables for smooth auto-scaling
let currentMin = cb.stat.min(data);
let currentMax = cb.stat.max(data);
let tickCounter = 0;

// The moving average and the trendline are drawn with two colors of the Okabe-Ito color palette
const averageColor = cb.plot.colorpalette("okabeito", 1);
const trendColor = cb.plot.colorpalette("okabeito", 3);

// Each data point is colored by how far it is from the moving average (as a z-score), with a custom color map from blue (below) through black to red (above)
const deviationColors = ["rgb(100, 100, 255)", "rgb(0, 0, 0)", "rgb(255, 100, 100)"];

const main = () => {
    // Update the data stream, shifting the oldest value out
    if (tickCounter % 3 === 0) {
        data.push(data[data.length - 1] + nextStep());
        data.shift();
        globalStep++;
    }
    tickCounter++;

    // Perform statistical analysis on the visible data
    const visibleData = data.slice(windowSize);
    const smoothed = cb.stat.meanMoving(data, windowSize); // smoothed[k] is the average of data[k] to data[k + windowSize - 1]
    const residuals = visibleData.map((value, i) => value - smoothed[i + 1]); // Distance of each visible point from its moving average
    const z = cb.stat.zscored(residuals);
    const mean = cb.stat.mean(visibleData);
    const dev = cb.stat.deviation(visibleData);
    const latestValue = data[data.length - 1];
    const trend = cb.stat.regression(visibleData.map((value, i) => [i, value]), "polynomial", 4); // 4th-degree polynomial trendline

    // Smooth auto-scaling
    const targetMin = cb.stat.min(visibleData) - 10;
    const targetMax = cb.stat.max(visibleData) + 10;
    currentMin += (targetMin - currentMin) * 0.05;
    currentMax += (targetMax - currentMax) * 0.05;

    // Helpers to map a visible point's position (0 is the oldest one) and value to screen coordinates, with larger values higher up
    const mapX = (i) => cb.numb.map(i, [0, visiblePoints - 1], [marginLeft, marginLeft + plotWidth]);
    const mapY = (value) => marginTop + plotHeight - cb.numb.map(value, [currentMin, currentMax], [0, plotHeight]);

    // Draw the background and the grid
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = "rgb(220, 220, 220)";
    ctx.lineWidth = 1;
    ctx.fillStyle = "black";
    ctx.font = "16px Times New Roman";
    for (let i = 0; i <= 4; i++) {
        const y = marginTop + (i / 4) * plotHeight, x = marginLeft + (i / 4) * plotWidth;
        ctx.beginPath();
        ctx.moveTo(marginLeft, y);
        ctx.lineTo(marginLeft + plotWidth, y);
        ctx.moveTo(x, marginTop);
        ctx.lineTo(x, marginTop + plotHeight);
        ctx.stroke();
        ctx.textAlign = "right";
        ctx.textBaseline = "middle";
        ctx.fillText((currentMax - (i / 4) * (currentMax - currentMin)).toFixed(1), marginLeft - 10, y);
        ctx.textAlign = "center";
        ctx.textBaseline = "top";
        ctx.fillText(Math.floor(globalStep - visiblePoints + (i / 4) * visiblePoints).toString(), x, marginTop + plotHeight + 10);
    }
    ctx.strokeStyle = "black";
    ctx.strokeRect(marginLeft, marginTop, plotWidth, plotHeight);

    // Begin the data stream graph
    ctx.save();
    ctx.beginPath();
    ctx.rect(marginLeft, marginTop, plotWidth, plotHeight);
    ctx.clip();

    // Draw the trendline
    ctx.strokeStyle = trendColor;
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    for (let i = 0; i < visiblePoints; i++) {
        if (i === 0) ctx.moveTo(mapX(i), mapY(trend.rule(i)));
        else ctx.lineTo(mapX(i), mapY(trend.rule(i)));
    }
    ctx.stroke();
    ctx.setLineDash([]);

    // Draw the raw data stream
    ctx.strokeStyle = "rgb(180, 180, 180)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i < visiblePoints; i++) {
        if (i === 0) ctx.moveTo(mapX(i), mapY(visibleData[i]));
        else ctx.lineTo(mapX(i), mapY(visibleData[i]));
    }
    ctx.stroke();

    // Draw the moving average
    ctx.strokeStyle = averageColor;
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (let i = 0; i < visiblePoints; i++) {
        if (i === 0) ctx.moveTo(mapX(i), mapY(smoothed[i + 1]));
        else ctx.lineTo(mapX(i), mapY(smoothed[i + 1]));
    }
    ctx.stroke();

    // Draw the data points colored by their z-scores, and circle the outliers (more than 2.5 standard deviations from the moving average)
    for (let i = 0; i < visiblePoints; i++) {
        const px = mapX(i), py = mapY(visibleData[i]);
        ctx.fillStyle = cb.plot.colormap(deviationColors, z[i], [-2.5, 2.5]);
        ctx.beginPath();
        ctx.arc(px, py, 3, 0, cb.PI(2));
        ctx.fill();
        if (Math.abs(z[i]) > 2.5) {
            ctx.strokeStyle = ctx.fillStyle;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(px, py, 10, 0, cb.PI(2));
            ctx.stroke();
        }
    }

    // End the data stream graph
    ctx.restore();

    // Show the statistics and a legend
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = "black";
    ctx.font = "40px Times New Roman";
    ctx.fillText("Latest value = " + latestValue.toFixed(3), 20, 55);
    ctx.font = "24px Times New Roman";
    ctx.fillText("Mean = " + mean.toFixed(3) + ", standard deviation = " + dev.toFixed(3), 20, 95);
    ctx.fillText("Minimum = " + (targetMin + 10).toFixed(1) + ", maximum = " + (targetMax - 10).toFixed(1), 20, 135);

    window.requestAnimationFrame(main);
};
main();
