/**
 * Custom Playwright Reporter to Output a Table of Results
 */
class TableReporter {
    constructor() {
        this.testCount = 0;
        this.failures = [];
    }

    onBegin(config, suite) {
        const maxDescWidth = 75;
        console.log(`Starting execution of ${suite.allTests().length} tests...`);
        console.log('');
        console.log(
            `| ${'#'.padEnd(3)} | ${'Status'.padEnd(8)} | ${'Description'.padEnd(
                maxDescWidth
            )} |`
        );
        console.log(`|${'-'.repeat(5)}|${'-'.repeat(10)}|${'-'.repeat(maxDescWidth + 2)}|`);
    }

    onTestEnd(test, result) {
        this.testCount++;
        const status = result.status.toUpperCase();

        // Extract a cleaner title
        const path = test.titlePath();
        let cleanTitleParts = path.slice(3);

        if (cleanTitleParts.length === 0) {
            cleanTitleParts = [path[path.length - 1]];
        }

        const fullTitle = cleanTitleParts.join(' › ');

        if (result.status === 'failed' || result.status === 'timedOut') {
            const error = result.error;
            let message = 'Unknown error';
            if (error) {
                // Strip ANSI codes if possible or just take the first line of the message
                message = error.message ? error.message.split('\n')[0] : (error.value || 'Error');
            }
            this.failures.push({
                num: this.testCount,
                title: fullTitle,
                message: message
            });
        }

        // Truncate if too long
        const maxDescWidth = 75;
        let description = fullTitle;
        if (description.length > maxDescWidth) {
            description = description.substring(0, maxDescWidth - 3) + '...';
        }

        const numStr = this.testCount.toString().padStart(2).padEnd(3);
        const statusStr = status.padEnd(8);
        const descStr = description.padEnd(maxDescWidth);

        console.log(`| ${numStr} | ${statusStr} | ${descStr} |`);
    }

    onEnd(result) {
        const maxDescWidth = 75;
        console.log(`|${'-'.repeat(5)}|${'-'.repeat(10)}|${'-'.repeat(maxDescWidth + 2)}|`);

        if (this.failures.length > 0) {
            console.log('');
            console.log('--- FAILURE SUMMARY ---');
            this.failures.forEach(f => {
                console.log(`[Test #${f.num}] ${f.title}`);
                console.log(`  Error: ${f.message}`);
                console.log('');
            });
        }

        console.log('');
        console.log(`Overall Result: ${result.status.toUpperCase()}`);
    }
}

export default TableReporter;
