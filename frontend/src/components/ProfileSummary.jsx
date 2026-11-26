// The profile computed on the server from the levels only (skillcard/ProfileSummary.java): no model call,
// so each line can be explained. Used on the owner's Skill Card and on the shared page.
export default function ProfileSummary({ profile }) {
  if (!profile) return null
  const rows = [
    ['Strongest in', profile.strongest],
    ['Can help others with', profile.canHelpWith],
    ['Prepare next', profile.prepareNext],
  ].filter(([, items]) => items?.length)

  return (
    <section className="profile" aria-label="Profile summary">
      <p className="sc__kicker">Profile</p>
      {profile.role && <p className="profile__role">{profile.archetype}</p>}
      <p className="profile__summary">{profile.summary}</p>
      {rows.length > 0 && (
        <dl className="profile__facts">
          {rows.map(([k, items]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{items.join(', ')}</dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  )
}
