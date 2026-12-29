import * as internals from "./profileSelectionScreen.js";
import { readyLastProfile } from "./enterProfile.js";

export function createProfileSelectionScreenMethods01() {
  const {
    MAX_PROFILES,
    ProfileManager,
    ProfileSyncService,
    AvatarRepository,
    MemberAccessRepository,
    ProfileBackgroundRepository,
    renderMemberBrandWordmark,
    t,
    getDefaultProfileColor,
    escapeHtml,
    getProfileInitial,
    resolveProfileAvatarUrl
  } = internals;

  const GEAR =
    "M19.14 12.94c.04-.3.06-.61.06-.94s-.02-.64-.07-.94l2.03-1.58a.5.5 0 0 0 .12-.61l-1.92-3.32a.49.49 0 0 0-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54A.48.48 0 0 0 13.92 2.4h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96a.48.48 0 0 0-.59.22L2.74 8.87a.48.48 0 0 0 .12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58a.49.49 0 0 0-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32a.48.48 0 0 0-.12-.61zM12 15.6a3.6 3.6 0 1 1 0-7.2 3.6 3.6 0 0 1 0 7.2z";

  return {
    async mount(params = {}) {
      this.container = document.getElementById("profileSelection");
      if (!this.container) {
        console.error("Missing #profileSelection container");
        return;
      }

      this.container.style.display = "block";
      this.screenMode = String(params?.mode || "selection").toLowerCase();
      this.returnRoute = String(params?.returnRoute || "");
      this.isManagementMode = this.screenMode === "management";
      this.managesHere = false;
      this.activeProfileId = String(ProfileManager.getActiveProfileId() || "1");
      this.focusKey = "";
      this.focusedNode = null;
      this.pendingFocusKey = "";
      this.lastProfileFocusKey = "profile:1";
      this.optionsProfileId = null;
      this.deleteProfileId = null;
      this._optionsDialog = null;
      this._deleteDialog = null;
      this.editorState = null;
      this.pinOverlayState = null;
      this.pinOverlayRenderState = null;
      this.pinOverlayPhase = "closed";
      this.pinOverlayError = "";
      this.pinActionMessage = "";
      this.pinEntryStage = "create";
      this.pinValue = "";
      this.pinDraftValue = "";
      this.profilePinEnabled = {};
      this.isPinOperationInProgress = false;
      this.pinActionMessageTimer = null;
      this.pinTransitionTimer = null;
      this.pinTransitionCallback = null;
      this.suppressedFocusClick = null;
      this.avatarCatalog = [];
      this.avatarImageUrlsById = {};
      this.profileBackgroundCatalog = [];
      this.memberAccess = MemberAccessRepository.getCurrentAccess();
      this.hasProfileAvatarAccess = false;
      this.hasProfileBackgroundAccess = false;
      this.memberAccessUnsubscribe = null;
      this.profileBackgroundUnsubscribe = null;
      this.isMounted = true;
      const mountToken = {};
      this.mountToken = mountToken;
      this.lastKeyboardActivation = null;
      this.isActivatingProfile = false;
      this.activatingProfileId = "";
      this._bgScreen = null;
      this._bgThemeColors = null;
      this._bgTargetColor = null;

      const skipInitialProfileSync = Boolean(params?.skipInitialProfileSync);
      this.profilePinEnabled = skipInitialProfileSync
        ? params?.profilePinEnabled || {}
        : { ...(ProfileSyncService.getCachedProfileLockStates() || {}) };
      this.profiles = await ProfileManager.getProfiles();
      if (!this.isMounted || this.mountToken !== mountToken) return;
      this.lastProfileFocusKey = `profile:${this.activeProfileId || "1"}`;
      this.render();
      if (!this.isManagementMode) readyLastProfile();

      // Display local profiles immediately, but keep profile actions behind the
      // same initial profile/lock refresh that previously blocked the screen.
      this.initialProfileSync = skipInitialProfileSync
        ? Promise.resolve()
        : Promise.all([ProfileSyncService.pull(), ProfileSyncService.pullProfileLockStates()]).then(async ([, pinStates]) => {
            const profiles = await ProfileManager.getProfiles();
            if (!this.isMounted || this.mountToken !== mountToken) return;
            this.profiles = profiles;
            this.profilePinEnabled = pinStates;
            this.render();
          });
      this.memberAccessUnsubscribe = MemberAccessRepository.subscribe((access) => {
        this.memberAccess = access;
        if (!this.isMounted || !this.profiles) {
          return;
        }
        void this.refreshMemberFeatures({ render: true }).catch((error) => {
          console.warn("Profile member features refresh failed", error);
        });
      });
      this.profileBackgroundUnsubscribe = ProfileBackgroundRepository.subscribe((catalog) => {
        this.profileBackgroundCatalog = Array.isArray(catalog) ? catalog : [];
        if (!this.isMounted) {
          return;
        }
        if (this.editorState) {
          this.render();
        } else {
          this.updateProfileBackground(this.getFocusedProfile());
        }
      });
    },
    async loadAvatarCatalog(hasMemberAccess = this.hasProfileAvatarAccess) {
      const mountToken = this.mountToken;
      let catalog;
      try {
        catalog = await AvatarRepository.getAvatarCatalog(Boolean(hasMemberAccess));
      } catch (error) {
        console.warn("Failed to load avatar catalog", error);
        catalog = [];
      }
      if (!this.isMounted || this.mountToken !== mountToken) return;
      this.avatarCatalog = catalog;
      this.avatarImageUrlsById = this.avatarCatalog.reduce((accumulator, avatar) => {
        accumulator[avatar.id] = avatar.imageUrl;
        return accumulator;
      }, {});
    },
    async refreshMemberFeatures({ render = false } = {}) {
      const mountToken = this.mountToken;
      const previousBackgroundAccess = Boolean(this.hasProfileBackgroundAccess);
      const access = await MemberAccessRepository.getAccess().catch(() => this.memberAccess);
      if (!this.isMounted || this.mountToken !== mountToken) return;
      this.memberAccess = access;
      this.hasProfileAvatarAccess = MemberAccessRepository.hasEntitlement(access, "PROFILE_AVATARS");
      this.hasProfileBackgroundAccess = MemberAccessRepository.hasEntitlement(access, "PROFILE_BACKGROUNDS");
      await this.loadAvatarCatalog(this.hasProfileAvatarAccess);
      if (!this.isMounted || this.mountToken !== mountToken) return;
      if (this.hasProfileBackgroundAccess) {
        const catalog = await ProfileBackgroundRepository.ensureLoaded();
        if (!this.isMounted || this.mountToken !== mountToken) return;
        this.profileBackgroundCatalog = catalog;
        const selectedId = this.getFocusedProfile()?.profileBackgroundId || null;
        void ProfileBackgroundRepository.loadSelectedAndPreload(selectedId);
      } else {
        if (previousBackgroundAccess || this.profileBackgroundCatalog.length) {
          ProfileBackgroundRepository.invalidateCache();
        }
        this.profileBackgroundCatalog = [];
      }
      if (render && this.isMounted) {
        this.render();
      }
    },
    getProfileById(profileId) {
      return (this.profiles || []).find((profile) => String(profile.id) === String(profileId)) || null;
    },
    getFocusedProfile() {
      const focusedProfileId = this.focusedNode?.dataset?.profileId;
      return this.getProfileById(focusedProfileId) || this.getProfileById(this.activeProfileId) || this.getVisibleProfiles()[0] || null;
    },
    getProfileBackgroundImageUrl(profile) {
      if (!this.hasProfileBackgroundAccess || !profile) {
        return null;
      }
      const customUrl = String(profile.profileBackgroundUrl || "").trim();
      return customUrl || ProfileBackgroundRepository.getImageUrl(profile.profileBackgroundId);
    },
    getVisibleProfiles() {
      return Array.isArray(this.profiles) ? this.profiles : [];
    },
    async refreshProfilePinStates() {
      this.profilePinEnabled = await ProfileSyncService.pullProfileLockStates();
    },
    isProfilePinEnabled(profileId) {
      const normalizedId = String(profileId || "");
      return Boolean(this.profilePinEnabled?.[normalizedId] || this.profilePinEnabled?.[Number(normalizedId)]);
    },
    getAvatarImageUrl(avatarId) {
      const normalizedId = String(avatarId || "").trim();
      if (!normalizedId) {
        return null;
      }
      return this.avatarImageUrlsById?.[normalizedId] || null;
    },
    getEditorSelectedAvatar() {
      if (!this.editorState?.selectedAvatarId) {
        return null;
      }
      return this.avatarCatalog.find((avatar) => avatar.id === this.editorState.selectedAvatarId) || null;
    },
    getEditorSelectedBackground() {
      const selectedId = String(this.editorState?.selectedBackgroundId || "").trim();
      if (!selectedId) {
        return null;
      }
      return this.profileBackgroundCatalog.find((background) => background.id === selectedId) || null;
    },
    getEditorBackgroundPreviewUrl() {
      const customUrl = String(this.editorState?.selectedBackgroundUrl || "").trim();
      return customUrl || this.getEditorSelectedBackground()?.imageUrl || null;
    },
    getFilteredEditorAvatars() {
      const category = String(this.editorState?.category || "all");
      if (category === "all") {
        return this.avatarCatalog;
      }
      if (category.toLowerCase() === "supporter") {
        return this.avatarCatalog.filter((avatar) => Boolean(avatar.memberOnly));
      }
      return this.avatarCatalog.filter(
        (avatar) => !avatar.memberOnly && String(avatar.category || "").toLowerCase() === category.toLowerCase()
      );
    },
    render() {
      const visibleProfiles = this.getVisibleProfiles();
      const canAddProfile = visibleProfiles.length < MAX_PROFILES;
      const totalItems = visibleProfiles.length;
      const gridClass = totalItems >= 5 ? "profile-grid profile-grid-compact" : "profile-grid";
      const title = this.isManagementMode
        ? t("profile_manage_title", {}, "Manage Profiles")
        : t("profile_selection_title", {}, "Who's watching?");
      const subtitle = this.isManagementMode
        ? t("profile_manage_subtitle", {}, "Select a profile to edit, switch, or create a new one")
        : t("profile_selection_subtitle", {}, "Select a profile to continue");
      const hint = this.isManagementMode
        ? t("profile_manage_hint", {}, "Select a profile to manage")
        : t("profile_selection_hint", {}, "Hold to manage profile");
      const renderedPinState = this.getRenderedPinOverlayState();
      const isPinActive = Boolean(renderedPinState);
      const pinScreenPhaseClass = isPinActive ? ` is-pin-${escapeHtml(this.pinOverlayPhase || "open")}` : "";
      const compactGridScreenClass = totalItems >= 5 ? " profile-screen-compact-grid" : "";

      this.container.innerHTML = `
          <div class="profile-screen${pinScreenPhaseClass}${compactGridScreenClass}">
            <div class="profile-screen-background" data-role="profile-screen-background" aria-hidden="true"></div>
            <div class="profile-main-layer"${isPinActive ? ' aria-hidden="true"' : ""}>
              ${renderMemberBrandWordmark({
                access: this.memberAccess,
                imageClass: "profile-logo",
                wrapperClass: "profile-brand-lockup"
              })}

              <h1 class="profile-title">${escapeHtml(title)}</h1>
              <p class="profile-subtitle">${escapeHtml(subtitle)}</p>

              <div class="${gridClass}" id="profileGrid" data-profile-item-count="${totalItems}">
                ${visibleProfiles.map((profile) => this.renderProfileCard(profile)).join("")}
              </div>
              ${this.renderPills(canAddProfile)}

              <p class="profile-hint">${escapeHtml(hint)}</p>
            </div>
            ${this.renderPinOverlay()}
          </div>
          ${this.renderEditorOverlay()}
          ${this.renderPinActionToast()}
        `;

      this.bindEvents();
      if (renderedPinState) {
        const pinProfile = this.getPinOverlayProfile();
        if (pinProfile?.avatarColorHex) {
          this.updateBackground(pinProfile.avatarColorHex);
        }
      }
      this.restoreFocus();
      this.updateProfileBackground(this.getFocusedProfile());
    },
    renderProfileCard(profile) {
      const avatarUrl = resolveProfileAvatarUrl(profile, (avatarId) => this.getAvatarImageUrl(avatarId));
      return `
          <div class="profile-card profile-focusable focusable" role="button" aria-label="${escapeHtml(profile.name)}"
               data-profile-id="${escapeHtml(profile.id)}"
               data-focus-key="profile:${escapeHtml(profile.id)}"
               tabindex="0">
            <div class="profile-avatar-ring">
              <div class="profile-avatar" style="background:${escapeHtml(profile.avatarColorHex || getDefaultProfileColor())}">
                ${
                  avatarUrl
                    ? `<img class="profile-avatar-image" src="${escapeHtml(avatarUrl)}" alt="${escapeHtml(profile.name)}"/>`
                    : escapeHtml(getProfileInitial(profile.name))
                }
              </div>
              ${profile.isPrimary ? `<span class="profile-primary-dot" aria-hidden="true">&#9733;</span>` : ""}
            </div>
            <div class="profile-name">${escapeHtml(profile.name)}</div>
            ${profile.isPrimary ? `<div class="profile-badge">${escapeHtml(t("profile_selection_primary_badge", {}, "PRIMARY"))}</div>` : `<div class="profile-badge-slot" aria-hidden="true"></div>`}
          </div>
        `;
    },
    /** Under the profiles, as on the Fire TV: a new one, and the page to change them. */
    renderPills(canAddProfile) {
      const pill = (id, text, icon) => `
          <div class="profile-card profile-pill profile-focusable focusable" role="button" data-profile-id="${id}" data-focus-key="profile:${id}" tabindex="0">
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="${icon}"/></svg><span dir="auto">${escapeHtml(text)}</span>
          </div>`;
      const pills = [
        canAddProfile && pill("add", t("profile_add_new", {}, "Add profile"), "M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6z"),
        !this.isManagementMode && pill("manage", t("profile_manage_title", {}, "Manage profiles"), GEAR)
      ];
      return `<div class="profile-pills">${pills.filter(Boolean).join("")}</div>`;
    }
  };
}
