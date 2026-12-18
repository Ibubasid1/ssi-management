import transporter from './mailer.js';

/**
 * Tells an organizer the outcome of an admin review.
 * The optional comment is included either way, as in API doc 4.2.
 */
export async function sendReviewNotification({ to, organizerName, eventName, decision, comment }) {
    const approved = decision === 'APPROVED';

    const subject = approved
        ? `Your event "${eventName}" has been approved`
        : `Your event "${eventName}" was not approved`;

    const lines = [
        `Hi ${organizerName},`,
        '',
        approved
            ? `Your event "${eventName}" has been approved and is now visible to students.`
            : `Your event "${eventName}" has been reviewed and was not approved, so it is not visible to students.`,
    ];

    if (comment) {
        lines.push('', 'Comment from the admin:', comment);
    }

    lines.push('', 'SSI Management');

    await transporter.sendMail({
        from: process.env.EMAIL_USER,
        to,
        subject,
        text: lines.join('\n'),
    });
}
