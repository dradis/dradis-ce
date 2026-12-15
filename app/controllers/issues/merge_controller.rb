class Issues::MergeController < IssuesController
  def new
    @issues = []

    if params[:ids]
      ids = params[:ids].split(',')
      @issues = current_project.issues.where(id: ids).includes(:tags).order(updated_at: :desc)
    end

    if @issues.count <= 1
      redirect_to projects_issues_url(current_project),
        alert: 'You need to select at least two issues to merge.'
    end
  end

  def create
    count = 0
    if params[:sources]

      # create new issue if existing issue not given
      if @issue.new_record?
        @issue.author ||= current_user.email
        if @issue.save && @issue.update(issue_params)
          @issue.tag_from_field_content!
          publish_event('issue.created', @issue.to_event_payload)
        end
      end

      if @issue.persisted?
        source_ids = current_project.issues.where(id: params[:sources]).pluck(:id) - [@issue.id]
        count = @issue.merge source_ids
      end

    end

    respond_to do |format|
      format.html do
        if count > 0
          redirect_to [current_project, @issue], notice: "#{count} #{'issue'.pluralize(count)} merged into #{@issue.title}."
        else
          redirect_to project_issues_path(current_project), alert: "Issues couldn't be merged."
        end
      end
      format.json
    end
  end

  private
  def liquid_resource_assigns; {}; end

  # Publishable#ensure_reviewer works out the record from the controller name,
  # which is "merge" here.
  def record
    current_project.issues.find(params[:target_id]) if params[:target_id].present?
  end

  def record_params
    issue_params
  end

  # The issue to keep comes from target_id. A blank one means "create a new
  # issue" from the submitted text.
  def set_or_initialize_issue
    @issue =
      if params[:target_id].present?
        current_project.issues.find(params[:target_id])
      elsif params[:issue]
        Issue.new(issue_params.except(:tag_list)) { |issue| issue.node = @issuelib }
      else
        Issue.new(node: @issuelib)
      end
  end
end
