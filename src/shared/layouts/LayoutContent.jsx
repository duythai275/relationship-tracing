import classNames from 'classnames'
import { layoutContentStyles } from './Layout.styles'

const contentBaseStyle = { flex: '0 1 100%', position: 'relative', overflow: 'auto' }

export const LayoutContent = ({ className, style, children }) => (
    <div
        className={classNames(
            className,
            layoutContentStyles.className,
            'layoutContentContainer'
        )}
        style={{ ...contentBaseStyle, ...style }}
    >
        {layoutContentStyles.styles}
        {children}
    </div>
)
