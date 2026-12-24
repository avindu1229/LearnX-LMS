using LearnX.Api.Common.Security;
using LearnX.Api.Modules.Identity;

namespace LearnX.Tests.Modules;

/// <summary>Module 1 rules: who may change an account, and what a closed account is told.</summary>
public class AccountRulesTests
{
    [Theory]
    [InlineData(Roles.Student, false, true)]
    [InlineData(Roles.Lecturer, false, true)]
    [InlineData(Roles.Admin, false, false)] // a normal admin cannot touch another admin
    [InlineData(Roles.Admin, true, true)]
    public void Only_a_super_admin_may_change_an_admin(string targetRole, bool superAdmin, bool expected) =>
        Assert.Equal(expected, AccountStatusRules.MayChange(targetRole, superAdmin));

    [Theory]
    [InlineData(ApprovalStatus.Rejected, false)]
    [InlineData(ApprovalStatus.Pending, false)]
    [InlineData(ApprovalStatus.Approved, true)]
    [InlineData(null, true)] // students and admins have no approval
    public void Only_an_approved_lecturer_can_be_reactivated(string? approval, bool allowed)
    {
        var problem = AccountStatusRules.FindProblem(AccountStatus.Deactivated, AccountStatus.Active, approval);
        Assert.Equal(allowed, problem is null);
    }

    [Theory]
    [InlineData(Roles.Lecturer, true, false)] // a lecturer goes straight to the dashboard
    [InlineData(Roles.Admin, true, true)]
    [InlineData(Roles.Admin, false, false)]
    public void Only_a_new_admin_must_change_the_password_first(string role, bool temporary, bool expected) =>
        Assert.Equal(expected, TemporaryPasswordRule.MustChangeFirst(role, temporary));

    [Fact]
    public void A_pending_account_cannot_be_suspended() =>
        Assert.NotNull(AccountStatusRules.FindProblem(AccountStatus.Pending, AccountStatus.Suspended, null));

    [Fact]
    public void A_rejected_lecturer_is_told_the_reason()
    {
        var account = new ProfileRow
        {
            Status = AccountStatus.Deactivated,
            ApprovalStatus = ApprovalStatus.Rejected,
            ReviewReason = "Certificate is missing",
        };
        Assert.Contains("Certificate is missing", ClosedAccountText.For(account));
    }
}
