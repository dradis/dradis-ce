class RevisionPresenter < BasePresenter
  presents :revision

  delegate :whodunnit, to: :revision

  def action
    if revision.event == 'create'
      revision.previous.present? ? 'Recovered' : 'Created'
    else # event can only be 'update' or 'destroy'
      revision.event.sub(/e?\z/, 'ed').capitalize
    end
  end

  def author
    @author ||= User.find_by(email: whodunnit)
  end

  # Falls back to the email for deleted users
  def author_name
    author.try(:name) || whodunnit.presence || 'System'
  end

  def created_at_ago
    h.local_time_ago(revision.created_at)
  end

  def revision_time
    h.local_time(revision.created_at, format: RevisionsHelper::DATE_FORMAT)
  end

  def selected?
    revision.id.to_s == h.params[:id]
  end

  # Uploads, imports and background jobs save revisions without a whodunnit
  def system?
    whodunnit.blank?
  end
end
