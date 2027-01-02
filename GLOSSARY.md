# Identity and Access

This context governs who can sign in to Finance Manager and which areas each
account can access.

## Language

<!-- markdownlint-disable MD036 -->

**Account**

A person's identity in Finance Manager. An account has a name, a **Username**,
a **Contact Email**, a password, and an **Access Profile**.

**Username**

The unique sign-in identifier assigned when an **Account** is created.

_Avoid_ name, display name.

**Contact Email**

The unique email address supplied by the **Administrator** when creating an
**Account**.

**Access Profile**

The classification of an **Account** that determines which areas and actions are
available. The profiles are **Administrator** and **User**.

_Avoid_ role, access role.

**Administrator**

The **Access Profile** that can create **User** accounts and perform a
**Password Reset** or **Second Factor Reset** on them. The
**Financial Workspace** is reserved for the **User** profile.

**User**

The **Access Profile** with access to the shared **Financial Workspace**.

**Temporary Password**

A system-issued password valid for up to 24 hours after account creation, a
**Password Reset**, a **Second Factor Reset**, or **Administrative Recovery**.
The account holder must replace it before entering the area for their
**Access Profile**.

**Password Reset**

An **Administrator** operation that replaces a **User** account's password with
a **Temporary Password** and ends its previous sessions while preserving its
**Second Factor**.

**Password Change**

An operation in which the account holder sets their own password. It is required
after a **Temporary Password** is issued and can be initiated after the first
sign-in.

**Second Factor**

An additional verification required for **Administrator** and **User** accounts.

**Recent Verification**

A confirmation of the **Second Factor** completed within the last 5 minutes,
required before sensitive operations such as creating an **Account**,
performing a **Password Reset** or **Second Factor Reset**, completing a
voluntary **Password Change**, or regenerating **Recovery Codes**.

_Avoid_ fresh admin, step-up.

**Recovery Code**

A single-use code an account holder can use in **Second Factor Recovery** to
regain access to their **Account** after losing access to their **Second
Factor**.

**Second Factor Recovery**

A self-service operation in which an account holder redeems a **Recovery Code**
with their password to remove their previous **Second Factor**, end previous
sessions, and enroll a new **Second Factor** within 15 minutes.

_Avoid_ access recovery.

**Second Factor Reset**

An **Administrator** operation that removes a **User** account's
**Second Factor** and **Recovery Codes**, replaces its password with a
**Temporary Password**, and ends its previous sessions.

**Administrative Recovery**

The emergency operation that restores access when the sole **Administrator**
cannot recover their **Account**. It ends previous sessions and requires the
account holder to set a new password before returning to the administration panel.

**Financial Workspace**

The shared area for accounts with the **User** profile.
